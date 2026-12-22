import { readFileSync } from 'node:fs';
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

  it('uses the WorkCard component', () => {
    expect(page).toContain('WorkCard');
  });

  it('uses the WorkFilter component', () => {
    expect(page).toContain('WorkFilter');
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

describe('work card component source', () => {
  const card = read('src/components/astro/WorkCard.astro');

  it('renders the case study CTA', () => {
    expect(card).toContain('View case study');
  });

  it('wires the custom cursor view hook', () => {
    expect(card).toContain('data-cursor="view"');
  });

  it('renders cover media with alt text', () => {
    expect(card).toContain('coverMedia.alt');
  });
});

describe('mobile-first styling', () => {
  const css = read('src/styles/global.css');

  it('uses no max-width media queries', () => {
    expect(css).not.toMatch(/@media[^{]*max-width/);
  });
});
