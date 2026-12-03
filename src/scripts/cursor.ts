import gsap from 'gsap';

import { animationAudit } from '../lib/animationAudit';
import { mediaMatches } from '../lib/media';

const FINE_POINTER = '(hover: hover) and (pointer: fine)';
const REDUCED_MOTION = '(prefers-reduced-motion: reduce)';

type CursorState = 'default' | 'magnet' | 'view' | 'expand';

interface CursorTarget {
  state: CursorState;
  element: HTMLElement | null;
}

interface CursorRefs {
  root: HTMLElement;
  ring: HTMLElement;
  dot: HTMLElement;
  ringX: (value: number) => void;
  ringY: (value: number) => void;
  dotX: (value: number) => void;
  dotY: (value: number) => void;
}

const EMPTY_TARGET: CursorTarget = { state: 'default', element: null };

/**
 * The cursor root is replaced on every navigation, so the bindings live in a
 * mutable record while the document-level listeners are bound exactly once.
 */
let refs: CursorRefs | null = null;
let target: CursorTarget = EMPTY_TARGET;
let unbindListeners: (() => void) | null = null;

/** Resolves the cursor state for the element currently under the pointer. */
function resolveTarget(node: EventTarget | null): CursorTarget {
  if (!(node instanceof Element)) return EMPTY_TARGET;

  const view = node.closest<HTMLElement>('[data-cursor="view"]');
  if (view) return { state: 'view', element: view };

  const expand = node.closest<HTMLElement>('[data-cursor="expand"]');
  if (expand) return { state: 'expand', element: expand };

  const actionable = node.closest<HTMLElement>('a[href], button, [data-magnetic]');
  if (actionable) return { state: 'magnet', element: actionable };

  return EMPTY_TARGET;
}

function applyState(state: CursorState): void {
  const current = refs;
  if (!current) return;
  if (current.root.dataset.state === state) return;

  current.root.dataset.state = state;

  const size = state === 'view' ? 92 : state === 'expand' ? 120 : state === 'magnet' ? 46 : 30;

  // Size is transitioned in CSS; only the target value is written here.
  current.ring.style.width = `${size}px`;
  current.ring.style.height = `${size}px`;

  gsap.to(current.dot, {
    opacity: state === 'magnet' ? 0 : 1,
    duration: 0.3,
    ease: 'power2.out',
  });
}

function handlePointerMove(event: PointerEvent): void {
  const current = refs;
  if (!current) return;
  if (event.pointerType === 'touch') return;

  const pointer = { x: event.clientX, y: event.clientY };

  if (current.root.dataset.visible !== 'true') current.root.dataset.visible = 'true';

  // Magnetised targets pull the ring towards their centre.
  let x = pointer.x;
  let y = pointer.y;

  if (target.state === 'magnet' && target.element) {
    const rect = target.element.getBoundingClientRect();
    x += (rect.left + rect.width / 2 - pointer.x) * 0.55;
    y += (rect.top + rect.height / 2 - pointer.y) * 0.55;
  }

  current.ringX(x);
  current.ringY(y);
  current.dotX(pointer.x);
  current.dotY(pointer.y);
}

/**
 * Binds the document-level listeners for the current page.
 *
 * The guard makes a double init harmless, but the listeners are no longer
 * permanent: the page teardown removes them so nothing survives a navigation
 * that it does not belong to.
 */
function bindListeners(): void {
  if (unbindListeners) return;

  const onPointerOver = (event: Event): void => {
    if (!refs) return;

    target = resolveTarget(event.target);
    applyState(target.state);
  };

  const onPointerLeave = (): void => {
    if (refs) refs.root.dataset.visible = 'false';
  };

  const onPointerEnter = (): void => {
    if (refs) refs.root.dataset.visible = 'true';
  };

  const onBlur = (): void => {
    if (refs) refs.root.dataset.visible = 'false';
  };

  document.addEventListener('pointermove', handlePointerMove, { passive: true });
  document.addEventListener('pointerover', onPointerOver);
  document.addEventListener('pointerleave', onPointerLeave);
  document.addEventListener('pointerenter', onPointerEnter);
  window.addEventListener('blur', onBlur);

  animationAudit.cursorBinds += 1;

  unbindListeners = () => {
    document.removeEventListener('pointermove', handlePointerMove);
    document.removeEventListener('pointerover', onPointerOver);
    document.removeEventListener('pointerleave', onPointerLeave);
    document.removeEventListener('pointerenter', onPointerEnter);
    window.removeEventListener('blur', onBlur);

    unbindListeners = null;
    animationAudit.cursorUnbinds += 1;
  };
}

export function initCursor(): () => void {
  const root = document.querySelector<HTMLElement>('[data-cursor-root]');
  const ring = root?.querySelector<HTMLElement>('[data-cursor-ring]');
  const dot = root?.querySelector<HTMLElement>('[data-cursor-dot]');

  if (!root || !ring || !dot) return () => {};

  if (!mediaMatches(FINE_POINTER) || mediaMatches(REDUCED_MOTION)) {
    unbindListeners?.();
    document.documentElement.classList.remove('has-custom-cursor');

    return () => {};
  }

  bindListeners();

  document.documentElement.classList.add('has-custom-cursor');
  root.dataset.visible = 'false';
  root.dataset.state = 'default';

  gsap.set(ring, { xPercent: -50, yPercent: -50 });
  gsap.set(dot, { xPercent: -50, yPercent: -50 });

  refs = {
    root,
    ring,
    dot,
    ringX: gsap.quickTo(ring, 'x', { duration: 0.42, ease: 'power3.out' }),
    ringY: gsap.quickTo(ring, 'y', { duration: 0.42, ease: 'power3.out' }),
    dotX: gsap.quickTo(dot, 'x', { duration: 0.12, ease: 'power2.out' }),
    dotY: gsap.quickTo(dot, 'y', { duration: 0.12, ease: 'power2.out' }),
  };
  target = EMPTY_TARGET;
  applyState('default');

  return () => {
    if (refs) gsap.killTweensOf([refs.ring, refs.dot]);

    unbindListeners?.();

    refs = null;
    target = EMPTY_TARGET;
    document.documentElement.classList.remove('has-custom-cursor');
  };
}
