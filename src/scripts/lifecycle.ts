export type Teardown = () => void;

export interface LifecycleInitializer {
  /** Stable name, reported by the audit snapshot. */
  id: string;
  /** Binds the current page and returns its teardown. */
  init: () => Teardown | void;
}

export interface LifecycleSnapshot {
  mounted: boolean;
  generation: number;
  mounts: number;
  /** Ids of the initializers currently alive. */
  active: string[];
}

const REDUCED_MOTION = '(prefers-reduced-motion: reduce)';

interface Registered {
  id: string;
  teardown: Teardown;
}

const noop = (): void => {};

/**
 * Owns the animation initializers of the current page.
 *
 * The router announces a new page with `astro:page-load` and the end of the
 * previous one with `astro:before-swap`, but it does not guarantee the order or
 * that either fires once: a failed navigation, a double dispatch or a safety-net
 * boot can all produce a second call. This controller makes those calls safe:
 *
 * - `mount()` is idempotent, so a page can never be initialized twice.
 * - `unmount()` runs every teardown newest-first, exactly once, and a throwing
 *   teardown cannot stop the rest.
 * - A change to `prefers-reduced-motion` remounts the page, because every
 *   initializer samples that preference when it runs.
 */
export class AnimationLifecycle {
  private readonly initializers: readonly LifecycleInitializer[];
  private registered: Registered[] = [];
  private media: MediaQueryList | null = null;
  private isMounted = false;
  private mountCount = 0;
  private generationCount = 0;

  constructor(initializers: readonly LifecycleInitializer[]) {
    this.initializers = initializers;
  }

  get mounted(): boolean {
    return this.isMounted;
  }

  get generation(): number {
    return this.generationCount;
  }

  get mounts(): number {
    return this.mountCount;
  }

  /** Binds the page. Returns false when it was already bound. */
  mount(): boolean {
    if (this.isMounted) return false;

    this.isMounted = true;
    this.mountCount += 1;
    this.generationCount += 1;

    this.watchMotionPreference();

    this.registered = this.initializers.map(({ id, init }) => {
      let teardown: Teardown = noop;

      try {
        teardown = init() ?? noop;
      } catch (error) {
        console.error(`[animation] "${id}" failed to initialize`, error);
      }

      return { id, teardown };
    });

    return true;
  }

  /** Releases the page. Safe to call when nothing is mounted. */
  unmount(): void {
    if (!this.isMounted) return;

    this.isMounted = false;

    const entries = this.registered;
    this.registered = [];

    for (let index = entries.length - 1; index >= 0; index -= 1) {
      try {
        entries[index].teardown();
      } catch (error) {
        console.error(`[animation] "${entries[index].id}" failed to tear down`, error);
      }
    }
  }

  /** Releases and binds the page again, so every effect re-reads the world. */
  remount(): void {
    this.unmount();
    this.mount();
  }

  /** Releases the page and stops listening for preference changes. */
  destroy(): void {
    this.unmount();

    if (this.media) {
      if (typeof this.media.removeEventListener === 'function') {
        this.media.removeEventListener('change', this.onMotionChange);
      }
      this.media = null;
    }
  }

  snapshot(): LifecycleSnapshot {
    return {
      mounted: this.isMounted,
      generation: this.generationCount,
      mounts: this.mountCount,
      active: this.registered.map((entry) => entry.id),
    };
  }

  private readonly onMotionChange = (): void => {
    this.remount();
  };

  private watchMotionPreference(): void {
    if (this.media) return;
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;

    this.media = window.matchMedia(REDUCED_MOTION);

    if (typeof this.media.addEventListener === 'function') {
      this.media.addEventListener('change', this.onMotionChange);
    }
  }
}
