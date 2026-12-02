import gsap from 'gsap';

const FINE_POINTER = '(hover: hover) and (pointer: fine)';
const REDUCED_MOTION = '(prefers-reduced-motion: reduce)';

type CursorState = 'default' | 'magnet' | 'view' | 'expand';

interface CursorTarget {
  state: CursorState;
  element: HTMLElement | null;
}

const EMPTY_TARGET: CursorTarget = { state: 'default', element: null };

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

/**
 * Magnetic custom cursor: a subtle ring that grows into a labelled disc over
 * cards, snaps onto buttons and inverts over the 3D canvas. Fine pointers only.
 */
export function initCustomCursor(): void {
  const root = document.querySelector<HTMLElement>('[data-cursor-root]');
  const ring = root?.querySelector<HTMLElement>('[data-cursor-ring]');
  const dot = root?.querySelector<HTMLElement>('[data-cursor-dot]');

  if (!root || !ring || !dot) return;
  if (!window.matchMedia(FINE_POINTER).matches) return;
  if (window.matchMedia(REDUCED_MOTION).matches) return;

  document.documentElement.classList.add('has-custom-cursor');
  root.dataset.visible = 'false';
  root.dataset.state = 'default';

  gsap.set(ring, { xPercent: -50, yPercent: -50 });
  gsap.set(dot, { xPercent: -50, yPercent: -50 });

  const ringX = gsap.quickTo(ring, 'x', { duration: 0.42, ease: 'power3.out' });
  const ringY = gsap.quickTo(ring, 'y', { duration: 0.42, ease: 'power3.out' });
  const dotX = gsap.quickTo(dot, 'x', { duration: 0.12, ease: 'power2.out' });
  const dotY = gsap.quickTo(dot, 'y', { duration: 0.12, ease: 'power2.out' });

  const pointer = { x: 0, y: 0 };
  let target: CursorTarget = EMPTY_TARGET;

  const applyState = (state: CursorState): void => {
    if (root.dataset.state === state) return;
    root.dataset.state = state;

    const size = state === 'view' ? 92 : state === 'expand' ? 120 : state === 'magnet' ? 46 : 30;

    // Size is transitioned in CSS; only the target value is written here.
    ring.style.width = `${size}px`;
    ring.style.height = `${size}px`;

    gsap.to(dot, {
      opacity: state === 'magnet' ? 0 : 1,
      duration: 0.3,
      ease: 'power2.out',
    });
  };

  const handlePointerMove = (event: PointerEvent): void => {
    if (event.pointerType === 'touch') return;

    pointer.x = event.clientX;
    pointer.y = event.clientY;

    if (root.dataset.visible !== 'true') root.dataset.visible = 'true';

    // Magnetised targets pull the ring towards their centre.
    let x = pointer.x;
    let y = pointer.y;

    if (target.state === 'magnet' && target.element) {
      const rect = target.element.getBoundingClientRect();
      x += (rect.left + rect.width / 2 - pointer.x) * 0.55;
      y += (rect.top + rect.height / 2 - pointer.y) * 0.55;
    }

    ringX(x);
    ringY(y);
    dotX(pointer.x);
    dotY(pointer.y);
  };

  document.addEventListener('pointermove', handlePointerMove, { passive: true });

  document.addEventListener('pointerover', (event) => {
    target = resolveTarget(event.target as Element | null);
    applyState(target.state);
  });

  document.addEventListener('pointerleave', () => {
    root.dataset.visible = 'false';
  });

  document.addEventListener('pointerenter', () => {
    root.dataset.visible = 'true';
  });

  window.addEventListener('blur', () => {
    root.dataset.visible = 'false';
  });
}

initCustomCursor();
