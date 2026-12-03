import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('lenis', () => {
  class FakeLenis {
    destroyed = 0;

    on(): void {}
    start(): void {}
    stop(): void {}
    raf(): void {}

    destroy(): void {
      this.destroyed += 1;
    }
  }

  return { default: FakeLenis };
});

import { animationAudit, resetAnimationAudit } from '../../src/lib/animationAudit';
import { onCoalescedResize } from '../../src/lib/resize';
import { getSmoothScroll, releaseSmoothScroll } from '../../src/lib/smoothScroll';
import { AnimationLifecycle, type LifecycleInitializer } from '../../src/scripts/lifecycle';

const ROOT = process.cwd();
const read = (path: string): string => readFileSync(join(ROOT, path), 'utf8');

interface MediaStub {
  reduced: boolean;
  listeners: Array<(event: MediaQueryListEvent) => void>;
}

const media: MediaStub = { reduced: false, listeners: [] };

function installMatchMedia(): void {
  media.reduced = false;
  media.listeners = [];

  window.matchMedia = ((query: string) => ({
    matches: query.includes('prefers-reduced-motion') ? media.reduced : false,
    media: query,
    onchange: null,
    addEventListener: (_type: string, listener: (event: MediaQueryListEvent) => void) => {
      media.listeners.push(listener);
    },
    removeEventListener: (_type: string, listener: (event: MediaQueryListEvent) => void) => {
      const index = media.listeners.indexOf(listener);
      if (index >= 0) media.listeners.splice(index, 1);
    },
    addListener: () => {},
    removeListener: () => {},
    dispatchEvent: () => false,
  })) as unknown as typeof window.matchMedia;
}

/** Flips the OS preference and notifies every active listener. */
function setReducedMotion(value: boolean): void {
  media.reduced = value;
  media.listeners.forEach((listener) => listener({ matches: value } as MediaQueryListEvent));
}

function makeInitializers(orders: string[][]) {
  const teardowns: string[] = [];

  const initializers: LifecycleInitializer[] = [
    {
      id: 'first',
      init: () => {
        orders.push(['init:first']);
        return () => teardowns.push('first');
      },
    },
    {
      id: 'second',
      init: () => {
        orders.push(['init:second']);
        return () => teardowns.push('second');
      },
    },
  ];

  return { initializers, teardowns };
}

beforeEach(() => {
  installMatchMedia();
  resetAnimationAudit();
});

afterEach(() => {
  releaseSmoothScroll();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('AnimationLifecycle', () => {
  it('runs every initializer once and exposes the active ids', () => {
    const calls: string[][] = [];
    const { initializers } = makeInitializers(calls);
    const lifecycle = new AnimationLifecycle(initializers);

    lifecycle.mount();

    expect(calls).toEqual([['init:first'], ['init:second']]);
    expect(lifecycle.mounted).toBe(true);
    expect(lifecycle.snapshot().active).toEqual(['first', 'second']);
    expect(lifecycle.generation).toBe(1);
    expect(lifecycle.mounts).toBe(1);
  });

  it('is idempotent: mounting twice without unmounting initializes nothing twice', () => {
    const calls: string[][] = [];
    const { initializers } = makeInitializers(calls);
    const lifecycle = new AnimationLifecycle(initializers);

    expect(lifecycle.mount()).toBe(true);
    expect(lifecycle.mount()).toBe(false);

    expect(calls).toHaveLength(2);
    expect(lifecycle.mounts).toBe(1);
    expect(lifecycle.generation).toBe(1);
  });

  it('tears down newest first, exactly once', () => {
    const calls: string[][] = [];
    const { initializers, teardowns } = makeInitializers(calls);
    const lifecycle = new AnimationLifecycle(initializers);

    lifecycle.mount();
    lifecycle.unmount();
    lifecycle.unmount();

    expect(teardowns).toEqual(['second', 'first']);
    expect(lifecycle.mounted).toBe(false);
    expect(lifecycle.snapshot().active).toEqual([]);
  });

  it('keeps tearing down when one teardown throws', () => {
    const errors = vi.spyOn(console, 'error').mockImplementation(() => {});
    const torn: string[] = [];
    const lifecycle = new AnimationLifecycle([
      { id: 'a', init: () => () => torn.push('a') },
      {
        id: 'b',
        init: () => () => {
          throw new Error('teardown failed');
        },
      },
      { id: 'c', init: () => () => torn.push('c') },
    ]);

    lifecycle.mount();
    expect(() => lifecycle.unmount()).not.toThrow();

    expect(torn).toEqual(['c', 'a']);
    expect(errors).toHaveBeenCalled();
  });

  it('re-initializes after an unmount and counts the generation', () => {
    const calls: string[][] = [];
    const { initializers } = makeInitializers(calls);
    const lifecycle = new AnimationLifecycle(initializers);

    lifecycle.mount();
    lifecycle.unmount();
    lifecycle.mount();

    expect(calls).toHaveLength(4);
    expect(lifecycle.generation).toBe(2);
    expect(lifecycle.mounts).toBe(2);
  });

  it('remounts when the OS motion preference changes', () => {
    const calls: string[][] = [];
    const { initializers } = makeInitializers(calls);
    const lifecycle = new AnimationLifecycle(initializers);

    lifecycle.mount();
    setReducedMotion(true);

    expect(lifecycle.mounts).toBe(2);
    expect(lifecycle.generation).toBe(2);
    expect(calls).toHaveLength(4);
  });

  it('stops watching the preference after destroy', () => {
    const calls: string[][] = [];
    const { initializers } = makeInitializers(calls);
    const lifecycle = new AnimationLifecycle(initializers);

    lifecycle.mount();
    lifecycle.destroy();
    setReducedMotion(true);

    expect(lifecycle.mounted).toBe(false);
    expect(lifecycle.mounts).toBe(1);
  });
});

describe('coalesced resize handling', () => {
  it('collapses a burst of resize events into one recalculation', () => {
    vi.useFakeTimers();
    const handler = vi.fn();
    const stop = onCoalescedResize(handler, 120);

    window.dispatchEvent(new Event('resize'));
    window.dispatchEvent(new Event('resize'));
    window.dispatchEvent(new Event('orientationchange'));

    expect(handler).not.toHaveBeenCalled();
    vi.advanceTimersByTime(130);
    expect(handler).toHaveBeenCalledTimes(1);

    stop();
  });

  it('removes both listeners and counts the teardown', () => {
    vi.useFakeTimers();
    const handler = vi.fn();
    const stop = onCoalescedResize(handler, 100);

    expect(animationAudit.resizeBinds).toBe(1);
    stop();

    window.dispatchEvent(new Event('resize'));
    vi.advanceTimersByTime(200);

    expect(handler).not.toHaveBeenCalled();
    expect(animationAudit.resizeUnbinds).toBe(1);
  });
});

describe('smooth scroll ownership', () => {
  it('creates a single instance across repeated calls', () => {
    const first = getSmoothScroll();
    const second = getSmoothScroll();

    expect(first).not.toBeNull();
    expect(second).toBe(first);
    expect(animationAudit.lenisCreated).toBe(1);
    expect(animationAudit.lenisActive).toBe(1);
  });

  it('never creates an instance under reduced motion', () => {
    media.reduced = true;

    expect(getSmoothScroll()).toBeNull();
    expect(animationAudit.lenisCreated).toBe(0);
  });

  it('releases the instance and its active flag', () => {
    const instance = getSmoothScroll();

    releaseSmoothScroll();

    expect(animationAudit.lenisActive).toBe(0);
    expect((instance as unknown as { destroyed: number })?.destroyed ?? 1).toBe(1);

    // A later call may create a replacement, and it is still a single one.
    expect(getSmoothScroll()).not.toBe(instance);
    expect(animationAudit.lenisCreated).toBe(2);
    expect(animationAudit.lenisActive).toBe(1);
  });
});

describe('lifecycle wiring', () => {
  it('drives the router events from the controller', () => {
    const app = read('src/scripts/app.ts');

    expect(app).toContain('AnimationLifecycle');
    expect(app).toContain('astro:page-load');
    expect(app).toContain('astro:before-swap');
    expect(app).toContain('__ccAnimation');
  });

  it('unbinds the cursor listeners with the page', () => {
    const cursor = read('src/scripts/cursor.ts');

    expect(cursor).toContain('removeEventListener');
    expect(cursor).toContain('cursorBinds');
  });

  it('kills scroll triggers created beyond the page baseline', () => {
    const scroll = read('src/scripts/scroll.ts');

    expect(scroll).toContain('ScrollTrigger.getAll');
    expect(scroll).toContain('onCoalescedResize');
    expect(scroll).toContain('releaseSmoothScroll');
  });

  it('releases the WebGL context when the hero scene is disposed', () => {
    const scene = read('src/three/HeroStarScene.ts');

    expect(scene).toContain('forceContextLoss');
    expect(scene).toContain('threeDisposed');
    expect(scene).toContain('cancelAnimationFrame');
  });

  it('introduces no max-width media query', () => {
    expect(read('src/styles/global.css')).not.toMatch(/@media[^{]*max-width/);
  });

  it('keeps the prohibited brand string out of the lifecycle modules', () => {
    [
      'src/scripts/lifecycle.ts',
      'src/lib/smoothScroll.ts',
      'src/lib/resize.ts',
      'src/lib/animationAudit.ts',
      'src/scripts/scroll.ts',
      'src/scripts/cursor.ts',
      'src/scripts/app.ts',
    ].forEach((path) => {
      expect(read(path).toLowerCase(), path).not.toContain('mixxy');
    });
  });
});
