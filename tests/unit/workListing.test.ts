import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

import {
  getPublishedWorkProjects,
  getFeaturedWorkProjects,
  getWorkCategories,
} from '../../src/lib/work';

const ROOT = process.cwd();
const read = (path: string): string => readFileSync(join(ROOT, path), 'utf8');

describe('work listing helpers', () => {
  it('publishes the five approved projects in editorial order', () => {
    const projects = getPublishedWorkProjects();
    expect(projects).toHaveLength(5);
    expect(projects.map((project) => project.index)).toEqual(['01', '02', '03', '04', '05']);
    expect(projects.map((project) => project.title)).toEqual([
      'TomaNote',
      'AV Seguros Real',
      'VERA',
      'Joyería Londres',
      'KAJJA',
    ]);
  });

  it('exposes featured projects from the typed collection', () => {
    const featured = getFeaturedWorkProjects();
    expect(featured.length).toBeGreaterThan(0);
    expect(featured.map((project) => project.slug)).toEqual(
      expect.arrayContaining(['tomanote', 'kajja']),
    );
  });

  it('derives unique, sorted categories', () => {
    const categories = getWorkCategories();
    expect(categories.length).toBeGreaterThan(1);
    expect(new Set(categories).size).toBe(categories.length);
    const sorted = [...categories].sort();
    expect(categories).toEqual(sorted);
  });
});

describe('work listing page source', () => {
  const page = read('src/pages/work/index.astro');

  it('reads published projects from the typed collection', () => {
    expect(page).toContain('getPublishedWorkProjects');
  });

  it('renders the fullscreen carousel section', () => {
    expect(page).toContain('class="carousel"');
  });

  it('limits the mosaic grid to five projects', () => {
    expect(page).toContain('slice(0, 5)');
  });

  it('uses asymmetric mosaic row ratios', () => {
    expect(page).toContain('grid-column: span 4');
    expect(page).toContain('grid-column: span 6');
    expect(page).toContain('grid-column: span 7');
    expect(page).toContain('grid-column: span 3');
    expect(page).toContain('grid-column: span 10');
  });

  it('uses native color tokens instead of hardcoded dark blue', () => {
    expect(page).not.toContain('#0a0b0c');
  });

  it('uses min-width media queries only', () => {
    expect(page).not.toMatch(/@media[^{]*max-width/);
  });

  it('renders the project search box', () => {
    expect(page).toContain('projectSearch');
  });

  it('posts the contact form to Formspree', () => {
    expect(page).toContain('https://formspree.io/f/xqaeebjq');
  });

  it('contains no prohibited brand string', () => {
    expect(page.toLowerCase()).not.toContain('mixxy');
  });
});

describe('homepage featured work source', () => {
  const page = read('src/pages/index.astro');

  it('reads featured projects from the typed collection', () => {
    expect(page).toContain('getFeaturedWorkProjects');
  });

  it('links to the work listing', () => {
    expect(page).toContain('ROUTES.work');
  });

  it('contains no prohibited brand string', () => {
    expect(page.toLowerCase()).not.toContain('mixxy');
  });
});

describe('work filter script', () => {
  const script = read('src/scripts/workFilter.ts');

  it('exports an initializer', () => {
    expect(script).toContain('export function initWorkFilter');
  });

  it('removes its listeners on teardown', () => {
    expect(script).toContain('removeEventListener');
  });

  it('updates the live count', () => {
    expect(script).toContain('case studies');
  });
});

describe('work reel script', () => {
  const script = read('src/scripts/workReel.ts');

  it('exports an initializer', () => {
    expect(script).toContain('export function initWorkReel');
  });

  it('removes its listeners on teardown', () => {
    expect(script).toContain('removeEventListener');
  });

  it('synchronizes the index indicator', () => {
    expect(script).toContain('data-reel-index');
  });
});

describe('work reel component source', () => {
  const reel = read('src/components/astro/WorkReel.astro');

  it('renders 16:9 media frames', () => {
    expect(reel).toContain('aspect-ratio: 16 / 9');
  });

  it('renders prev and next controls', () => {
    expect(reel).toContain('data-reel-prev');
    expect(reel).toContain('data-reel-next');
  });

  it('renders the index indicator', () => {
    expect(reel).toContain('data-reel-index');
  });

  it('wires the custom cursor view hook on media', () => {
    expect(reel).toContain('transition:name');
  });
});

describe('work list component source', () => {
  const list = read('src/components/astro/WorkList.astro');

  it('renders the case study CTA', () => {
    expect(list).toContain('View case study');
  });

  it('wires the custom cursor view hook', () => {
    expect(list).toContain('data-cursor="view"');
  });

  it('renders cover media alt text via reel', () => {
    const reel = read('src/components/astro/WorkReel.astro');
    expect(reel).toContain('coverMedia.alt');
  });
});

describe('mobile-first styling', () => {
  const css = read('src/styles/global.css');

  it('uses no max-width media queries', () => {
    expect(css).not.toMatch(/@media[^{]*max-width/);
  });
});

describe('temporary file hygiene', () => {
  it('does not keep temp.html in the repository root', () => {
    expect(existsSync(join(ROOT, 'temp.html'))).toBe(false);
  });
});
