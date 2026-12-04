/**
 * Cursor target resolution and magnetic pull decisions.
 *
 * `data-cursor-no-pull` opts an element and its descendants out of magnetic
 * behaviour: the ring tracks the pointer exactly instead of being pulled towards
 * the element's centre, and `magnetic.ts` leaves the element untranslated.
 *
 * Full-screen menu rows use it because a row spans the overlay width, so a
 * centre pull would drag the ring across the whole row instead of following the
 * pointer. The overlay chrome uses it so nothing inside the overlay moves under
 * the cursor. Compact standalone controls keep the magnetic behaviour.
 */

export type CursorState = 'default' | 'precise' | 'magnet' | 'view' | 'expand';

export interface CursorTarget {
  state: CursorState;
  element: HTMLElement | null;
}

export interface PointerPosition {
  x: number;
  y: number;
}

export interface TargetRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

/** Attribute (and selector) that disables the magnetic pull for a subtree. */
export const CURSOR_NO_PULL_ATTRIBUTE = 'data-cursor-no-pull';
export const CURSOR_NO_PULL_SELECTOR = `[${CURSOR_NO_PULL_ATTRIBUTE}]`;

/** How much of the distance to an element centre the ring covers when magnetised. */
export const MAGNET_PULL = 0.55;

/** Interactive elements the cursor reacts to. */
export const INTERACTIVE_SELECTOR = 'a[href], button, [data-magnetic]';

/**
 * Ring diameter per state. `precise` keeps the link-sized ring of `magnet` so a
 * menu row still reads as interactive, it just never pulls the ring away.
 */
export const CURSOR_RING_SIZES: Readonly<Record<CursorState, number>> = {
  default: 30,
  precise: 46,
  magnet: 46,
  view: 92,
  expand: 120,
};

export const EMPTY_CURSOR_TARGET: CursorTarget = { state: 'default', element: null };

/** Whether the element sits inside an opted-out (`data-cursor-no-pull`) subtree. */
export function isInsideNoPullRegion(element: Element): boolean {
  return element.closest(CURSOR_NO_PULL_SELECTOR) !== null;
}

/**
 * Resolves the cursor state for the element currently under the pointer.
 *
 * An explicit cursor label (`data-cursor="view"` / `"expand"`) always wins, so a
 * labelled surface inside an opted-out region keeps its label. Beyond that, an
 * interactive element resolves to `precise` when it is inside an opted-out
 * region and to `magnet` otherwise.
 */
export function resolveCursorTarget(node: EventTarget | null): CursorTarget {
  if (!(node instanceof Element)) return EMPTY_CURSOR_TARGET;

  const view = node.closest<HTMLElement>('[data-cursor="view"]');
  if (view) return { state: 'view', element: view };

  const expand = node.closest<HTMLElement>('[data-cursor="expand"]');
  if (expand) return { state: 'expand', element: expand };

  const actionable = node.closest<HTMLElement>(INTERACTIVE_SELECTOR);
  if (!actionable) return EMPTY_CURSOR_TARGET;

  return {
    state: isInsideNoPullRegion(actionable) ? 'precise' : 'magnet',
    element: actionable,
  };
}

/**
 * Displacement applied to the ring position for the element under the pointer.
 *
 * Only `magnet` pulls; every other state leaves the ring on the pointer, which is
 * what keeps full-screen menu rows precise.
 */
export function cursorPullOffset(
  state: CursorState,
  pointer: PointerPosition,
  rect: TargetRect | null,
): PointerPosition {
  if (state !== 'magnet' || !rect) return { x: 0, y: 0 };

  return {
    x: (rect.left + rect.width / 2 - pointer.x) * MAGNET_PULL,
    y: (rect.top + rect.height / 2 - pointer.y) * MAGNET_PULL,
  };
}

/** Whether `magnetic.ts` should translate this element on pointer move. */
export function shouldMagnetise(element: Element): boolean {
  return !isInsideNoPullRegion(element);
}
