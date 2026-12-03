import { animationAudit } from './animationAudit';

/** Long enough to swallow a window drag, short enough to feel immediate. */
const DEFAULT_DELAY = 150;

/**
 * Runs `handler` once per burst of resize and orientation changes.
 *
 * `resize` fires tens of times per second while a window is dragged, and every
 * ScrollTrigger refresh measures the whole document. Coalescing keeps that to
 * one recalculation per gesture. Returns the teardown that removes both
 * listeners and cancels a pending run.
 */
export function onCoalescedResize(
  handler: () => void,
  delay: number = DEFAULT_DELAY,
): () => void {
  if (typeof window === 'undefined') return () => {};

  let timer = 0;

  const schedule = (): void => {
    window.clearTimeout(timer);
    timer = window.setTimeout(handler, delay);
  };

  window.addEventListener('resize', schedule, { passive: true });
  window.addEventListener('orientationchange', schedule);
  animationAudit.resizeBinds += 1;

  return () => {
    window.clearTimeout(timer);
    window.removeEventListener('resize', schedule);
    window.removeEventListener('orientationchange', schedule);
    animationAudit.resizeUnbinds += 1;
  };
}
