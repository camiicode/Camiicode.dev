import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { afterEach, describe, expect, it } from 'vitest';

import { FEATURED_PROJECTS, STUDIO_PROJECTS } from '../../src/lib/content';
import { applyStoredTheme } from '../../src/lib/theme';
import { projectViewTransitionName } from '../../src/lib/transitions';
import { initCursor } from '../../src/scripts/cursor';
import { initMagnetic } from '../../src/scripts/magnetic';
import { initLanguage } from '../../src/scripts/language';
import { initMenu } from '../../src/scripts/menu';
import { initScroll } from '../../src/scripts/scroll';
import { initTilt } from '../../src/scripts/tilt';

const ROOT = process.cwd();
const read = (path: string): string => readFileSync(join(ROOT, path), 'utf8');

afterEach(() => {
  localStorage.clear();
  document.documentElement.removeAttribute('data-theme');
});

describe('projectViewTransitionName', () => {
  it('builds a stable name per section and slug', () => {
    expect(projectViewTransitionName('work', 'tomanote')).toBe('work-tomanote');
    expect(projectViewTransitionName('lab', 'kajja')).toBe('lab-kajja');
  });

  it('is a valid CSS ident', () => {
    FEATURED_PROJECTS.forEach((project) => {
      expect(projectViewTransitionName('work', project.slug)).toMatch(/^[a-z][a-z0-9-]*$/);
    });
  });

  it('is unique across every project of both sections', () => {
    const names = [
      ...FEATURED_PROJECTS.map((project) => projectViewTransitionName('work', project.slug)),
      ...STUDIO_PROJECTS.map((project) => projectViewTransitionName('lab', project.slug)),
    ];

    expect(new Set(names).size).toBe(names.length);
  });

  it('refuses to build a name from an invalid slug', () => {
    expect(() => projectViewTransitionName('work', 'Spring Step')).toThrow(/slug/i);
  });
});

describe('router wiring', () => {
  it('mounts the client router in the base layout', () => {
    const source = read('src/layouts/BaseLayout.astro');

    expect(source).toContain('astro:transitions');
    expect(source).toContain('ClientRouter');
  });

  it('drives the script lifecycle from the transition events', () => {
    const source = read('src/scripts/app.ts');

    ['astro:page-load', 'astro:before-swap', 'astro:after-swap'].forEach((event) => {
      expect(source, `app.ts must listen to ${event}`).toContain(event);
    });
  });

  it('restores the theme after the document has been swapped', () => {
    expect(read('src/scripts/app.ts')).toContain('applyStoredTheme');
  });
});

describe('script lifecycle', () => {
  it.each([
    ['menu', initMenu],
    ['scroll', initScroll],
    ['cursor', initCursor],
    ['magnetic', initMagnetic],
    ['tilt', initTilt],
    ['language', initLanguage],
  ])('%s exports an init function that returns a teardown', (_name, init) => {
    expect(typeof init).toBe('function');

    const teardown = init();

    expect(typeof teardown).toBe('function');
    expect(() => teardown()).not.toThrow();
  });

  it('initializes nothing at import time', () => {
    ['menu', 'scroll', 'cursor', 'magnetic', 'tilt', 'language'].forEach((name) => {
      const source = read(`src/scripts/${name}.ts`);

      // A module-level boot call sits at column 0; the same call inside an
      // initializer is indented and is exactly what this task introduced.
      expect(source, `${name}.ts must not boot on import`).not.toMatch(/^init\w+\(\);$/m);
    });
  });
});

describe('applyStoredTheme', () => {
  it('restores the stored light palette', () => {
    localStorage.setItem('cc-theme', 'light');

    expect(applyStoredTheme(document.documentElement)).toBe('light');
    expect(document.documentElement.dataset.theme).toBe('light');
  });

  it('falls back to dark for an unknown stored value', () => {
    localStorage.setItem('cc-theme', 'sepia');

    expect(applyStoredTheme(document.documentElement)).toBe('dark');
    expect(document.documentElement.dataset.theme).toBe('dark');
  });

  it('still applies dark when storage throws', () => {
    const original = Object.getOwnPropertyDescriptor(window, 'localStorage');

    Object.defineProperty(window, 'localStorage', {
      configurable: true,
      get() {
        throw new Error('blocked');
      },
    });

    expect(applyStoredTheme(document.documentElement)).toBe('dark');

    if (original) Object.defineProperty(window, 'localStorage', original);
  });
});

describe('shared elements', () => {
  it('names the detail heading from the same helper as the card', () => {
    const detail = read('src/pages/work/[slug].astro');

    expect(detail).toContain('projectViewTransitionName');
    expect(detail).toContain('headingTransitionName');
  });

  it('lets the shared page wrapper forward a transition name to the heading', () => {
    const layout = read('src/layouts/ContentLayout.astro');

    expect(layout).toContain('headingTransitionName');
    expect(layout).toContain('transition:name');
  });

  it('names the work and lab cards', () => {
    ['src/pages/work/index.astro', 'src/pages/lab/index.astro'].forEach((path) => {
      // The work listing delegates card markup to WorkReel.astro, which carries
      // the shared transition name; the lab listing keeps it inline.
      const source =
        path === 'src/pages/work/index.astro'
          ? read('src/pages/work/index.astro') + read('src/components/astro/WorkReel.astro')
          : read(path);
      expect(source, path).toContain('transition:name');
      expect(source, path).toContain('projectViewTransitionName');
    });
  });
});

describe('transition styling', () => {
  const css = (): string => read('src/styles/global.css');

  it('disables view transition animation under reduced motion', () => {
    expect(css()).toMatch(/prefers-reduced-motion[\s\S]*::view-transition/);
  });

  it('describes an editorial root transition', () => {
    expect(css()).toContain('::view-transition');
  });

  it('introduces no max-width media query', () => {
    expect(css()).not.toMatch(/@media[^{]*max-width/);
  });

  it('keeps the prohibited brand string out of the new wiring', () => {
    ['src/lib/transitions.ts', 'src/scripts/app.ts', 'src/layouts/ContentLayout.astro'].forEach(
      (path) => {
        expect(read(path).toLowerCase(), path).not.toContain('mixxy');
      },
    );
  });
});
