/**
 * Shared, window-backed scroll state for the hero.
 *
 * The Astro scroll engine writes the normalized hero progress and the Three.js
 * island reads it every frame, so both bundles stay in sync even though they are
 * built as separate chunks.
 */
export interface HeroScrollState {
  /** 0 at the top of the hero, 1 once it has scrolled past. */
  progress: number;
}

declare global {
  interface Window {
    __ccHeroScroll?: HeroScrollState;
  }
}

export function getHeroScroll(): HeroScrollState {
  if (typeof window === 'undefined') return { progress: 0 };

  window.__ccHeroScroll ??= { progress: 0 };
  return window.__ccHeroScroll;
}
