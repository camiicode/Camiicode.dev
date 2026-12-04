import gsap from 'gsap';

import { animationAudit } from '../lib/animationAudit';
import {
  CURSOR_RING_SIZES,
  CUSTOM_CURSOR_CLASS,
  EMPTY_CURSOR_TARGET,
  cursorPullOffset,
  resolveCursorTarget,
  type CursorState,
  type CursorTarget,
} from '../lib/cursorTarget';
import { mediaMatches } from '../lib/media';

const FINE_POINTER = '(hover: hover) and (pointer: fine)';
const REDUCED_MOTION = '(prefers-reduced-motion: reduce)';

interface CursorRefs {
  root: HTMLElement;
  ring: HTMLElement;
  dot: HTMLElement;
  ringX: (value: number) => void;
  ringY: (value: number) => void;
  dotX: (value: number) => void;
  dotY: (value: number) => void;
}

/**
 * The cursor root is replaced on every navigation, so the bindings live in a
 * mutable record while the document-level listeners are bound exactly once.
 */
let refs: CursorRefs | null = null;
let target: CursorTarget = EMPTY_CURSOR_TARGET;
let unbindListeners: (() => void) | null = null;

function applyState(state: CursorState): void {
  const current = refs;
  if (!current) return;
  if (current.root.dataset.state === state) return;

  current.root.dataset.state = state;

  const size = CURSOR_RING_SIZES[state];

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

  // Only magnetised targets pull the ring towards their centre; an opted-out
  // subtree (`data-cursor-no-pull`) keeps the ring exactly on the pointer.
  const rect = target.element ? target.element.getBoundingClientRect() : null;
  const pull = cursorPullOffset(target.state, pointer, rect);
  const x = pointer.x + pull.x;
  const y = pointer.y + pull.y;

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

    target = resolveCursorTarget(event.target);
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
    document.documentElement.classList.remove(CUSTOM_CURSOR_CLASS);

    return () => {};
  }

  bindListeners();

  document.documentElement.classList.add(CUSTOM_CURSOR_CLASS);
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
  target = EMPTY_CURSOR_TARGET;
  applyState('default');

  return () => {
    if (refs) gsap.killTweensOf([refs.ring, refs.dot]);

    unbindListeners?.();

    refs = null;
    target = EMPTY_CURSOR_TARGET;
    document.documentElement.classList.remove(CUSTOM_CURSOR_CLASS);
  };
}
