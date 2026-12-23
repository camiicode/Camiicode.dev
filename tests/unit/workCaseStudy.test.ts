import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

import {
  getCaseStudyPaths,
  getRelatedWorkProjects,
  getWorkProjectBySlug,
  isVideoSource,
  getCaseStudyGallery,
  getCaseStudyImpactItems,
} from '../../src/lib/work';

const ROOT = process.cwd();
const read = (path: string): string => readFileSync(join(ROOT, path), 'utf8');

function validEntry(overrides: Record<string, unknown> = {}) {
  return {
    title: 'Sample Project',
    slug: 'sample-project',
    index: '01',
    summary: 'A sample project summary.',
    category: 'Product',
    year: 2026,
    role: 'Lead Developer',
    responsibilities: ['Architected the solution'],
    technologies: ['Astro', 'TypeScript'],
    overview: 'Overview text.',
    challenge: ['Challenge bullet'],
    approach: { discover: 'Discover phase.', define: 'Define phase.', deliver: 'Deliver phase.' },
    results: ['Result one'],
    impactHighlights: ['Highlight one'],
    coverMedia: { src: '/work/sample-project/cover.webp', alt: 'Cover alt' },
    showcaseMedia: { src: '/work/sample-project/showcase.webp', alt: 'Showcase alt' },
    gallery: [{ src: '/work/sample-project/gallery-01.webp', alt: 'Gallery alt' }],
    featured: true,
    featuredOrder: 1,
    seo: { title: 'Sample SEO title', description: 'Sample SEO description' },
    published: true,
    ...overrides,
  };
}

describe('case study path generation', () => {
  it('generates a path for every published project', () => {
    const paths = getCaseStudyPaths();
    expect(paths).toHaveLength(5);
    expect(paths.map((entry) => entry.params.slug)).toEqual([
      'tomanote',
      'av-seguros-real',
      'vera',
      'joyeria-londres',
      'kajja',
    ]);
    paths.forEach((entry) => {
      expect(entry.props.project).toBeDefined();
      expect(entry.props.project.slug).toBe(entry.params.slug);
    });
  });

  it('excludes unpublished entries', () => {
    const published = validEntry({ slug: 'live-project', published: true });
    const draft = validEntry({ slug: 'draft-project', published: false });
    const paths = getCaseStudyPaths([published, draft] as never);
    expect(paths.map((entry) => entry.params.slug)).toEqual(['live-project']);
  });

  it('returns paths sorted by index', () => {
    const paths = getCaseStudyPaths();
    const indexes = paths.map((entry) => entry.props.project.index);
    expect(indexes).toEqual([...indexes].sort());
  });
});

describe('case study media helpers', () => {
  it('detects video sources by extension', () => {
    expect(isVideoSource('/work/kajja/showcase.mp4')).toBe(true);
    expect(isVideoSource('https://example.com/clip.webm')).toBe(true);
    expect(isVideoSource('/work/kajja/showcase.gif')).toBe(false);
    expect(isVideoSource('/work/kajja/showcase.webp')).toBe(false);
    expect(isVideoSource('/work/kajja/showcase.svg')).toBe(false);
  });

  it('builds a five-item gallery for a project', () => {
    const project = getWorkProjectBySlug('kajja')!;
    const gallery = getCaseStudyGallery(project);
    expect(gallery).toHaveLength(5);
    gallery.forEach((media) => expect(media.alt.length).toBeGreaterThan(0));
    expect(gallery[0].src).toBe(project.showcaseMedia.src);
  });

  it('composes at most four impact items from verified results', () => {
    const project = getWorkProjectBySlug('tomanote')!;
    const items = getCaseStudyImpactItems(project);
    expect(items.length).toBeGreaterThan(0);
    expect(items.length).toBeLessThanOrEqual(4);
    expect(items).toContain(project.results[0]);
    project.results.forEach((result) => {
      expect(items).toContain(result);
    });
  });
});

describe('case study related projects', () => {
  it('returns three related projects excluding the current one', () => {
    const related = getRelatedWorkProjects('vera');
    expect(related).toHaveLength(3);
    expect(related.every((project) => project.slug !== 'vera')).toBe(true);
    expect(new Set(related.map((project) => project.slug)).size).toBe(3);
  });

  it('returns at most the available published projects', () => {
    const related = getRelatedWorkProjects('tomanote');
    expect(related.length).toBeLessThanOrEqual(3);
    expect(related.every((project) => project.slug !== 'tomanote')).toBe(true);
  });
});

describe('case study page source', () => {
  const page = read('src/pages/work/[slug].astro');

  it('exports getStaticPaths', () => {
    expect(page).toContain('export function getStaticPaths');
  });

  it('generates paths from the typed collection', () => {
    expect(page).toContain('getCaseStudyPaths');
  });

  it('uses the shared base layout', () => {
    expect(page).toContain('BaseLayout');
  });

  it('does not add a duplicate fixed navbar', () => {
    expect(page).not.toContain('topbar');
  });

  it('uses native color tokens', () => {
    expect(page).toContain('--cc-primary-dark');
  });

  it('wires the custom cursor view hook', () => {
    expect(page).toContain('data-cursor="view"');
  });

  it('renders the visit live site link with noopener noreferrer', () => {
    expect(page).toContain('Visit live site');
    expect(page).toContain('rel="noopener noreferrer"');
  });

  it('renders the case study counter', () => {
    expect(page).toContain('Case Study');
  });

  it('uses min-width media queries only', () => {
    expect(page).not.toMatch(/@media[^{]*max-width/);
  });

  it('contains no prohibited brand string', () => {
    expect(page.toLowerCase()).not.toContain('mixxy');
  });
});

describe('temporary file hygiene', () => {
  it('does not keep temp2.html in the repository root', () => {
    expect(existsSync(join(ROOT, 'temp2.html'))).toBe(false);
  });
});
