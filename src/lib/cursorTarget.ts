/**
 * Cursor target resolution, the interactive selector contract and magnetic pull
 * decisions.
 *
 * `INTERACTIVE_SELECTOR` is the single authoritative list of elements that run
 * under the custom cursor. The same list is mirrored in `src/styles/global.css`
 * (the `cursor: none` reset and the native-pointer fallback) and
 * `tests/unit/cursor-selectors.test.ts` fails if the two ever diverge, so a new
 * interactive component cannot silently miss either rule.
 *
 * `TEXT_ENTRY_SELECTOR` is the explicit exclusion: text fields keep their native
 * caret while the ring is active, because hiding the I-beam over an input makes
 * typing harder, not more consistent.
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

/** Root class that marks the custom cursor as active on `<html>`. */
export const CUSTOM_CURSOR_CLASS = 'has-custom-cursor';

/** Attribute (and selector) that disables the magnetic pull for a subtree. */
export const CURSOR_NO_PULL_ATTRIBUTE = 'data-cursor-no-pull';
export const CURSOR_NO_PULL_SELECTOR = `[${CURSOR_NO_PULL_ATTRIBUTE}]`;

/** How much of the distance to an element centre the ring covers when magnetised. */
export const MAGNET_PULL = 0.55;

/**
 * Native text entry: these controls keep the browser caret instead of a cursor
 * state. Button-like and toggle inputs are excluded from the `:not()` chain
 * because they are interactive surfaces, not text fields.
 */
export const TEXT_ENTRY_SELECTOR = [
  'textarea',
  'select',
  "[contenteditable='true']",
  "input:not([type='button']):not([type='submit']):not([type='reset']):not([type='checkbox']):not([type='radio']):not([type='range']):not([type='color']):not([type='file'])",
].join(', ');

/**
 * Interactive elements the cursor reacts to. Mirrored verbatim in the
 * stylesheet contract; keep the order stable so both lists stay comparable.
 */
export const INTERACTIVE_SELECTOR = [
  'a[href]',
  'button',
  'summary',
  "[role='button']",
  'label[for]',
  "input[type='button']",
  "input[type='submit']",
  "input[type='reset']",
  "input[type='checkbox']",
  "input[type='radio']",
  "input[type='range']",
  "input[type='color']",
  "input[type='file']",
  '[data-magnetic]',
  '[data-cursor]',
  '[data-tilt]',
  '[data-cursor-interactive]',
].join(', ');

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

/** Whether the element is a text field that must keep the native caret. */
export function isTextEntry(element: Element): boolean {
  return element.closest(TEXT_ENTRY_SELECTOR) !== null;
}

/**
 * Resolves the cursor state for the element currently under the pointer.
 *
 * Text entry resolves to `default` first, so an ancestor label can never take
 * the caret away from a field. Beyond that, an explicit cursor label
 * (`data-cursor="view"` / `"expand"`) always wins, so a labelled surface inside
 * an opted-out region keeps its label. Any other interactive element resolves
 * to `precise` when it is inside an opted-out region and to `magnet` otherwise.
 */
export function resolveCursorTarget(node: EventTarget | null): CursorTarget {
  if (!(node instanceof Element)) return EMPTY_CURSOR_TARGET;

  // The native caret wins over every custom state, even inside a labelled card.
  if (isTextEntry(node)) return EMPTY_CURSOR_TARGET;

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
