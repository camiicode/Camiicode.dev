import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';

import { animationAudit } from './animationAudit';
import { mediaMatches } from './media';

export const REDUCED_MOTION = '(prefers-reduced-motion: reduce)';

/**
 * Lenis drives the whole document rather than a single page.
 *
 * Creating a second instance would fight the first one, and destroying it on
 * every navigation would re-create it just as often, so this module owns the
 * single instance explicitly: one creation, one ticker registration, and a
 * `release()` used only when the visitor asks for reduced motion.
 */
let instance: Lenis | null = null;
let tickerCallback: ((time: number) => void) | null = null;

function isSupported(): boolean {
  return typeof window !== 'undefined' && typeof window.matchMedia === 'function';
}

/** Returns the smooth scroller, creating it at most once per document. */
export function getSmoothScroll(): Lenis | null {
  if (instance) return instance;

  // The test environment and reduced-motion visitors get native scrolling.
  if (!isSupported() || mediaMatches(REDUCED_MOTION)) return null;

  const created = new Lenis({
    duration: 1.1,
    easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
    smoothWheel: true,
    touchMultiplier: 1.4,
    wheelMultiplier: 1,
  });

  created.on('scroll', () => ScrollTrigger.update());

  tickerCallback = (time: number) => created.raf(time * 1000);
  gsap.ticker.add(tickerCallback);
  gsap.ticker.lagSmoothing(0);

  instance = created;
  animationAudit.lenisCreated += 1;
  animationAudit.lenisActive = 1;

  return instance;
}

/** Destroys the instance, unregisters its ticker and clears the active flag. */
export function releaseSmoothScroll(): void {
  if (tickerCallback) {
    gsap.ticker.remove(tickerCallback);
    tickerCallback = null;
  }

  instance?.destroy();
  instance = null;
  animationAudit.lenisActive = 0;
}

export function isSmoothScrolling(): boolean {
  return instance !== null;
}
