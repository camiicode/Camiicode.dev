import { describe, expect, it } from 'vitest';

import {
  DYNAMIC_SECTIONS,
  NAV_ITEMS,
  ROUTES,
  detailPath,
  isKnownPath,
  isValidSlug,
  matchDynamicRoute,
  normalizePath,
  resolveRoute,
} from '../../src/lib/routes';

describe('route map', () => {
  it('declares the final public route structure', () => {
    expect(ROUTES).toEqual({
      home: '/',
      work: '/work',
      lab: '/lab',
      about: '/about',
      resume: '/resume',
      blog: '/blog',
      contact: '/contact',
    });
  });

  it('keeps route identifiers and paths unique', () => {
    const ids = Object.keys(ROUTES);
    const paths = Object.values(ROUTES);

    expect(new Set(ids).size).toBe(ids.length);
    expect(new Set(paths).size).toBe(paths.length);
  });

  it('uses lowercase, slash-prefixed paths without trailing slashes', () => {
    Object.values(ROUTES).forEach((path) => {
      expect(path).toMatch(/^\/[a-z-]*$/);
      expect(path === '/' || !path.endsWith('/')).toBe(true);
    });
  });

  it('declares the dynamic sections that own detail routes', () => {
    expect(DYNAMIC_SECTIONS).toEqual(['work', 'lab', 'blog']);
  });
});

describe('normalizePath', () => {
  it.each([
    ['/', '/'],
    ['', '/'],
    ['work', '/work'],
    ['/work/', '/work'],
    ['/work?tab=all', '/work'],
    ['/work#projects', '/work'],
    ['/work/tomanote/', '/work/tomanote'],
    ['//lab//', '/lab'],
  ])('normalizes %j to %j', (input, expected) => {
    expect(normalizePath(input)).toBe(expected);
  });

  it('preserves path case so routing stays case-sensitive', () => {
    expect(normalizePath('/Work')).toBe('/Work');
  });
});

describe('resolveRoute', () => {
  it.each([
    ['/', 'home'],
    ['/work', 'work'],
    ['/lab/', 'lab'],
    ['/about', 'about'],
    ['/resume', 'resume'],
    ['/blog', 'blog'],
    ['/contact', 'contact'],
  ])('resolves %j to the %s route', (path, id) => {
    expect(resolveRoute(path)).toBe(id);
  });

  it('returns null for unknown, dynamic and nested paths', () => {
    expect(resolveRoute('/unknown')).toBeNull();
    expect(resolveRoute('/work/tomanote')).toBeNull();
    expect(resolveRoute('/work/extra/deep')).toBeNull();
  });
});

describe('isValidSlug', () => {
  it.each(['tomanote', 'spring-step', 'vera-2', 'a'])('accepts %j', (slug) => {
    expect(isValidSlug(slug)).toBe(true);
  });

  it.each([
    ['', 'empty string'],
    ['Tomanote', 'uppercase letters'],
    ['-leading', 'leading dash'],
    ['trailing-', 'trailing dash'],
    ['double--dash', 'repeated dash'],
    ['with space', 'space'],
    ['ñandú', 'non-ascii characters'],
    ['under_score', 'underscore'],
    ['trailing\n', 'trailing whitespace'],
  ])('rejects %j (%s)', (slug) => {
    expect(isValidSlug(slug)).toBe(false);
  });
});

describe('matchDynamicRoute', () => {
  it('resolves a section and a valid slug', () => {
    expect(matchDynamicRoute('/work/tomanote')).toEqual({ section: 'work', slug: 'tomanote' });
    expect(matchDynamicRoute('/lab/spring-step/')).toEqual({ section: 'lab', slug: 'spring-step' });
    expect(matchDynamicRoute('/blog/why-i-build')).toEqual({
      section: 'blog',
      slug: 'why-i-build',
    });
  });

  it('rejects section indexes, unknown sections and invalid slugs', () => {
    expect(matchDynamicRoute('/work')).toBeNull();
    expect(matchDynamicRoute('/blog/')).toBeNull();
    expect(matchDynamicRoute('/unknown/tomanote')).toBeNull();
    expect(matchDynamicRoute('/work/Tomanote')).toBeNull();
    expect(matchDynamicRoute('/work/not-a-slug!')).toBeNull();
    expect(matchDynamicRoute('/work/tomanote/extra')).toBeNull();
  });
});

describe('isKnownPath', () => {
  it.each(['/', '/work', '/lab', '/about', '/resume', '/blog', '/contact'])(
    'accepts the static route %j',
    (path) => {
      expect(isKnownPath(path)).toBe(true);
    },
  );

  it.each(['/work/tomanote', '/lab/kajja', '/blog/why-i-build'])(
    'accepts the dynamic route %j',
    (path) => {
      expect(isKnownPath(path)).toBe(true);
    },
  );

  it('normalizes before matching, so a trailing slash stays valid', () => {
    expect(isKnownPath('/work/')).toBe(true);
    expect(isKnownPath('/lab//')).toBe(true);
  });

  it.each(['/unknown', '/work/tomanote/extra', '/contacto', '/work/Tomanote'])(
    'rejects %j',
    (path) => {
      expect(isKnownPath(path)).toBe(false);
    },
  );
});

describe('detailPath', () => {
  it('builds a detail path from a section and a slug', () => {
    expect(detailPath('work', 'spring-step')).toBe('/work/spring-step');
    expect(detailPath('blog', 'why-i-build')).toBe('/blog/why-i-build');
  });

  it('throws on an invalid slug instead of emitting a broken link', () => {
    expect(() => detailPath('work', 'Spring Step')).toThrow(/slug/i);
  });

  it('throws on an unknown section', () => {
    expect(() => detailPath('news' as never, 'tomanote')).toThrow(/section/i);
  });
});

describe('navigation items', () => {
  it('covers every declared route in declaration order', () => {
    expect(NAV_ITEMS.map((item) => item.href)).toEqual(Object.values(ROUTES));
    expect(NAV_ITEMS.map((item) => item.id)).toEqual(Object.keys(ROUTES));
  });

  it('labels every item and points at a known path', () => {
    NAV_ITEMS.forEach((item) => {
      expect(item.label.trim()).toBe(item.label);
      expect(item.label.length).toBeGreaterThan(0);
      expect(isKnownPath(item.href)).toBe(true);
    });
  });
});
