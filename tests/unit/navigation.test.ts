import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

import {
  NAV_ITEMS,
  ROUTES,
  activeNavId,
  ariaCurrentValue,
  isNavItemActive,
} from '../../src/lib/routes';

// Vitest runs from the project root, which is also where every source path below is resolved.
const ROOT = process.cwd();
const read = (path: string): string => readFileSync(join(ROOT, path), 'utf8');

function walk(directory: string): string[] {
  return readdirSync(join(ROOT, directory)).flatMap((entry) => {
    const path = join(directory, entry).replaceAll('\\', '/');

    return statSync(join(ROOT, path)).isDirectory() ? walk(path) : [path];
  });
}

const PAGES = walk('src/pages').filter((path) => path.endsWith('.astro'));
const SUBPAGES = PAGES.filter((path) => path !== 'src/pages/index.astro');

describe('information architecture', () => {
  it('declares the canonical navigation order', () => {
    expect(NAV_ITEMS.map((item) => item.id)).toEqual([
      'home',
      'work',
      'lab',
      'about',
      'resume',
      'blog',
      'contact',
    ]);
  });

  it('labels every entry in the interface language', () => {
    expect(NAV_ITEMS.map((item) => item.label)).toEqual([
      'Home',
      'Work',
      'LAB',
      'About',
      'CV',
      'Blog',
      'Contact',
    ]);
  });

  it('maps every entry to its declared route', () => {
    NAV_ITEMS.forEach((item) => {
      expect(item.href).toBe(ROUTES[item.id]);
    });
  });

  it('points at real routes instead of homepage-only hash anchors', () => {
    NAV_ITEMS.forEach((item) => {
      expect(item.href.startsWith('/')).toBe(true);
      expect(item.href).not.toContain('#');
    });
  });
});

describe('activeNavId', () => {
  it.each([
    ['/', 'home'],
    ['/work', 'work'],
    ['/lab', 'lab'],
    ['/about', 'about'],
    ['/resume', 'resume'],
    ['/blog', 'blog'],
    ['/contact', 'contact'],
  ])('resolves the exact route %j to %s', (path, id) => {
    expect(activeNavId(path)).toBe(id);
  });

  it.each([
    ['/work/tomanote', 'work'],
    ['/work/spring-step/', 'work'],
    ['/lab/kajja', 'lab'],
    ['/blog/why-i-build', 'blog'],
  ])('resolves the nested route %j to its %s section', (path, id) => {
    expect(activeNavId(path)).toBe(id);
  });

  it.each(['/this-route-does-not-exist', '/work/Tomanote', '/contacto', '/work/tomanote/extra'])(
    'returns null for %j',
    (path) => {
      expect(activeNavId(path)).toBeNull();
    },
  );

  it('ignores the query string and the fragment', () => {
    expect(activeNavId('/work?filter=all')).toBe('work');
    expect(activeNavId('/lab#projects')).toBe('lab');
  });
});

describe('isNavItemActive', () => {
  it('marks the current route', () => {
    expect(isNavItemActive('/work', 'work')).toBe(true);
  });

  it('marks the parent section of a nested route', () => {
    expect(isNavItemActive('/work/tomanote', 'work')).toBe(true);
    expect(isNavItemActive('/lab/kajja', 'lab')).toBe(true);
  });

  it('never marks an unrelated entry', () => {
    expect(isNavItemActive('/work', 'lab')).toBe(false);
    expect(isNavItemActive('/work/tomanote', 'blog')).toBe(false);
  });

  it('marks exactly one entry per known path', () => {
    ['/', '/work', '/lab', '/about', '/resume', '/blog', '/contact', '/work/tomanote'].forEach(
      (path) => {
        expect(NAV_ITEMS.filter((item) => isNavItemActive(path, item.id))).toHaveLength(1);
      },
    );
  });
});

describe('ariaCurrentValue', () => {
  it('uses "page" for an exact route match', () => {
    expect(ariaCurrentValue('/', 'home')).toBe('page');
    expect(ariaCurrentValue('/work', 'work')).toBe('page');
  });

  it('uses "true" for the parent section of a nested route', () => {
    expect(ariaCurrentValue('/work/tomanote', 'work')).toBe('true');
    expect(ariaCurrentValue('/blog/why-i-build', 'blog')).toBe('true');
  });

  it('returns undefined for inactive entries', () => {
    expect(ariaCurrentValue('/work', 'lab')).toBeUndefined();
    expect(ariaCurrentValue('/', 'work')).toBeUndefined();
  });
});

describe('navigation components', () => {
  const components = ['Menu.astro', 'Footer.astro'].map((name) =>
    read(`src/components/astro/${name}`),
  );

  it('drives every global navigation from the shared route map', () => {
    components.forEach((source) => {
      expect(source).toContain('lib/routes');
      expect(source).toContain('NAV_ITEMS');
    });
  });

  it('contains no hardcoded hash anchors', () => {
    components.forEach((source) => {
      expect(source).not.toMatch(/href=["']#/);
    });
  });

  it('resolves the active entry from the current path', () => {
    const source = read('src/components/astro/Menu.astro');

    expect(source).toContain('Astro.url.pathname');
    expect(source).toContain('ariaCurrentValue');
  });
});

describe('shared layouts', () => {
  it('keeps a single base layout that owns the persistent shell', () => {
    const source = read('src/layouts/BaseLayout.astro');

    ['Header.astro', 'Menu.astro', 'Footer.astro'].forEach((component) => {
      expect(source, `BaseLayout must render ${component}`).toContain(component);
    });

    ['skip-link', 'href="#main"', '<main id="main">', '<slot />'].forEach((token) => {
      expect(source, `BaseLayout must expose ${token}`).toContain(token);
    });
  });

  it('wraps every page in a shared layout', () => {
    PAGES.forEach((path) => {
      expect(read(path), `${path} must use a shared layout`).toMatch(/from '.*layouts\//);
    });
  });

  it('removes the duplicated section shell from every subpage', () => {
    expect(SUBPAGES.length).toBeGreaterThan(0);

    SUBPAGES.forEach((path) => {
      const source = read(path);

      // /work uses full-width temp.html sections (like the homepage), so it
      // intentionally uses BaseLayout instead of the shared page wrapper.
      // /work/[slug] case study pages also use the full-bleed temp2.html layout.
      if (
        path !== 'src/pages/work/index.astro' &&
        path !== 'src/pages/work/[slug].astro' &&
        path !== 'src/pages/404.astro'
      ) {
        expect(source, `${path} must reuse the shared page wrapper`).toContain('ContentLayout');
      }
      expect(source, `${path} must not repeat the section wrapper`).not.toContain('section-shell');
      expect(source, `${path} must not repeat the section heading`).not.toContain('section-heading');
    });
  });
});

describe('mobile-first styling', () => {
  it('never shrinks a layout with a max-width media query', () => {
    expect(read('src/styles/global.css')).not.toMatch(/@media[^{]*max-width/);
  });
});

describe('content policy', () => {
  it('keeps the prohibited brand string out of layouts and navigation', () => {
    [
      'src/layouts/BaseLayout.astro',
      'src/layouts/ContentLayout.astro',
      'src/components/astro/Header.astro',
      'src/components/astro/Menu.astro',
      'src/components/astro/Footer.astro',
      'src/lib/routes.ts',
    ].forEach((path) => {
      expect(read(path).toLowerCase(), path).not.toContain('mixxy');
    });
  });
});
