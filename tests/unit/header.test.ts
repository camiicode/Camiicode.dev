import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

const ROOT = process.cwd();
const read = (path: string): string => readFileSync(join(ROOT, path), 'utf8');

describe('Header.astro minimalist contract', () => {
  const header = read('src/components/astro/Header.astro');

  it('contains no inline primary navigation element', () => {
    expect(header).not.toMatch(/<nav\b/);
    expect(header).not.toContain('data-primary-nav');
    expect(header).not.toContain('data-nav-link');
  });

  it('keeps the brand link and the menu toggle', () => {
    expect(header).toContain('CAMIICODE');
    expect(header).toContain('data-menu-toggle');
    expect(header).toContain('ROUTES.home');
  });

  it('does not list the canonical routes inline', () => {
    // The header must not render a nav link carrying a route id.
    expect(header).not.toContain('data-nav-link={item.id}');
    expect(header).not.toContain('NAV_ITEMS.map');
  });
});

describe('primary navigation exclusivity', () => {
  const header = read('src/components/astro/Header.astro');
  const menu = read('src/components/astro/Menu.astro');
  const footer = read('src/components/astro/Footer.astro');

  it('lives in both Menu.astro and Footer.astro', () => {
    [menu, footer].forEach((source) => {
      expect(source).toContain('NAV_ITEMS');
      expect(source).toContain('ariaCurrentValue');
    });
  });

  it('is absent from Header.astro', () => {
    expect(header).not.toContain('NAV_ITEMS');
    expect(header).not.toContain('data-nav-link');
  });
});

describe('dead header navigation styling', () => {
  const css = read('src/styles/global.css');

  it('contains no .site-nav selector', () => {
    expect(css).not.toMatch(/\.site-nav/);
  });
});

describe('mobile-first styling', () => {
  const css = read('src/styles/global.css');

  it('uses no max-width media queries', () => {
    expect(css).not.toMatch(/@media[^{]*max-width/);
  });
});

describe('prohibited brand string', () => {
  const files = [
    'src/components/astro/Header.astro',
    'src/components/astro/Menu.astro',
    'src/components/astro/Footer.astro',
  ];

  it('never appears in the navigation surfaces', () => {
    files.forEach((path) => {
      expect(read(path).toLowerCase(), path).not.toContain('mixxy');
    });
  });
});