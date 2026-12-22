/**
 * Counters for the animation lifecycle.
 *
 * They exist so the E2E suite (and a curious engineer in the console) can prove
 * that repeated navigation does not accumulate instances. `window.__ccAnimation`
 * exposes a read-only snapshot built from this module.
 */
export interface AnimationAuditCounters {
  /** Lenis instances ever created. */
  lenisCreated: number;
  /** 1 while a Lenis instance is alive, 0 otherwise. */
  lenisActive: number;
  /** Document listeners bound for the custom cursor. */
  cursorBinds: number;
  /** Document listeners removed for the custom cursor. */
  cursorUnbinds: number;
  /** Three.js scenes ever constructed. */
  threeCreated: number;
  /** Three.js scenes disposed. */
  threeDisposed: number;
  /** Coalesced resize handlers registered. */
  resizeBinds: number;
  /** Coalesced resize handlers removed. */
  resizeUnbinds: number;
}

export const animationAudit: AnimationAuditCounters = {
  lenisCreated: 0,
  lenisActive: 0,
  cursorBinds: 0,
  cursorUnbinds: 0,
  threeCreated: 0,
  threeDisposed: 0,
  resizeBinds: 0,
  resizeUnbinds: 0,
};

export interface AnimationSnapshot extends AnimationAuditCounters {
  /** Listeners currently attached (binds minus unbinds). */
  cursorActive: number;
  /** Scenes currently alive (created minus disposed). */
  threeActive: number;
  /** ScrollTriggers alive right now, across every page. */
  scrollTriggers: number;
  mounted: boolean;
  generation: number;
  mounts: number;
}

export function resetAnimationAudit(): void {
  (Object.keys(animationAudit) as Array<keyof AnimationAuditCounters>).forEach((key) => {
    animationAudit[key] = 0;
  });
}

declare global {
  interface Window {
    __ccAnimation?: { snapshot: () => AnimationSnapshot };
  }
}
