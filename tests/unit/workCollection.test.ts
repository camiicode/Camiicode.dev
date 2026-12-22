import { describe, expect, it } from 'vitest';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

import {
  workSchema,
  mediaSchema,
  getAllWorkProjects,
  getPublishedWorkProjects,
  getFeaturedWorkProjects,
  getWorkProjectBySlug,
  getAdjacentWorkProjects,
  validateWorkCollection,
} from '../../src/lib/work';

const PROJECT_ROOT = resolve(process.cwd());
const CONTENT_DIR = resolve(PROJECT_ROOT, 'src', 'content', 'work');
const PUBLIC_DIR = resolve(PROJECT_ROOT, 'public');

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
    approach: {
      discover: 'Discover phase.',
      define: 'Define phase.',
      deliver: 'Deliver phase.',
    },
    results: ['Result one'],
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

describe('work media schema', () => {
  it('accepts a media item with alt text', () => {
    expect(() => mediaSchema.parse({ src: '/x.webp', alt: 'alt' })).not.toThrow();
  });

  it('rejects a media item without alt text', () => {
    expect(() => mediaSchema.parse({ src: '/x.webp', alt: '' })).toThrow();
    expect(() => mediaSchema.parse({ src: '/x.webp' })).toThrow();
  });
});

describe('work content schema', () => {
  it('parses a complete valid entry', () => {
    expect(() => workSchema.parse(validEntry())).not.toThrow();
  });

  it('rejects an entry missing a required field', () => {
    const required = [
      'title',
      'slug',
      'index',
      'summary',
      'category',
      'year',
      'role',
      'responsibilities',
      'technologies',
      'overview',
      'challenge',
      'approach',
      'results',
      'coverMedia',
      'showcaseMedia',
      'gallery',
      'featured',
      'featuredOrder',
      'seo',
      'published',
    ];
    for (const field of required) {
      const entry = { ...validEntry() };
      delete (entry as Record<string, unknown>)[field];
      expect(() => workSchema.parse(entry), `missing ${field}`).toThrow();
    }
  });

  it('rejects an invalid slug format', () => {
    expect(() => workSchema.parse(validEntry({ slug: 'Bad_Slug' }))).toThrow();
    expect(() => workSchema.parse(validEntry({ slug: 'UPPER' }))).toThrow();
  });

  it('rejects empty technologies', () => {
    expect(() => workSchema.parse(validEntry({ technologies: [] }))).toThrow();
  });

  it('rejects empty challenge', () => {
    expect(() => workSchema.parse(validEntry({ challenge: [] }))).toThrow();
  });

  it('rejects a media item missing alt text', () => {
    expect(() =>
      workSchema.parse(validEntry({ coverMedia: { src: '/x.webp', alt: '' } })),
    ).toThrow();
    expect(() =>
      workSchema.parse(validEntry({ showcaseMedia: { src: '/x.webp' } })),
    ).toThrow();
    expect(() =>
      workSchema.parse(validEntry({ gallery: [{ src: '/x.webp', alt: '' }] })),
    ).toThrow();
  });

  it('rejects invalid external URLs', () => {
    expect(() =>
      workSchema.parse(validEntry({ liveUrl: 'not-a-url' })),
    ).toThrow();
    expect(() =>
      workSchema.parse(validEntry({ seo: { title: 't', description: 'd', canonical: 'nope' } })),
    ).toThrow();
  });

  it('requires approach discover/define/deliver phases', () => {
    expect(() =>
      workSchema.parse(validEntry({ approach: { discover: 'd', define: 'df' } })),
    ).toThrow();
  });
});

describe('work content collection entries', () => {
  it('has a content directory with json entries', () => {
    expect(existsSync(CONTENT_DIR)).toBe(true);
    const files = readdirSync(CONTENT_DIR).filter((f) => f.endsWith('.json'));
    expect(files.length).toBe(5);
  });

  it('loads all five approved projects as valid entries', () => {
    const projects = getAllWorkProjects();
    expect(projects).toHaveLength(5);
    const slugs = projects.map((p) => p.slug);
    expect(slugs).toEqual(
      expect.arrayContaining(['tomanote', 'av-seguros-real', 'vera', 'joyeria-londres', 'kajja']),
    );
    for (const project of projects) {
      expect(() => workSchema.parse(project)).not.toThrow();
    }
  });

  it('links KAJJA to https://kajja.online', () => {
    const kajja = getWorkProjectBySlug('kajja');
    expect(kajja).toBeDefined();
    expect(kajja?.liveUrl).toBe('https://kajja.online');
  });

  it('contains zero occurrences of prohibited brand strings', () => {
    const files = readdirSync(CONTENT_DIR);
    for (const file of files) {
      const raw = readFileSync(join(CONTENT_DIR, file), 'utf8').toLowerCase();
      expect(raw).not.toContain('mixxy');
    }
  });

  it('resolves every referenced media asset under public/', () => {
    const projects = getAllWorkProjects();
    for (const project of projects) {
      const mediaItems = [project.coverMedia, project.showcaseMedia, ...project.gallery];
      for (const media of mediaItems) {
        if (media.src.startsWith('http')) continue;
        const relative = media.src.replace(/^\//, '');
        const absolute = join(PUBLIC_DIR, relative);
        expect(existsSync(absolute), `${project.slug}: ${media.src}`).toBe(true);
      }
    }
  });
});

describe('work sorting helpers', () => {
  it('getPublishedWorkProjects returns published entries sorted by featuredOrder then index', () => {
    const result = getPublishedWorkProjects();
    const published = result.filter((p) => p.published);
    expect(result).toHaveLength(published.length);
    for (let i = 1; i < result.length; i++) {
      const prev = result[i - 1];
      const curr = result[i];
      const prevKey = (prev.featuredOrder ?? 0) * 1000 + Number(prev.index);
      const currKey = (curr.featuredOrder ?? 0) * 1000 + Number(curr.index);
      expect(prevKey).toBeLessThanOrEqual(currKey);
    }
  });

  it('getFeaturedWorkProjects returns featured published entries sorted by featuredOrder', () => {
    const result = getFeaturedWorkProjects();
    for (const project of result) {
      expect(project.featured).toBe(true);
      expect(project.published).toBe(true);
    }
    for (let i = 1; i < result.length; i++) {
      expect(result[i - 1].featuredOrder).toBeLessThanOrEqual(result[i].featuredOrder);
    }
  });

  it('getWorkProjectBySlug returns the matching entry', () => {
    expect(getWorkProjectBySlug('tomanote')?.slug).toBe('tomanote');
    expect(getWorkProjectBySlug('does-not-exist')).toBeUndefined();
  });

  it('getAdjacentWorkProjects resolves previous and next by index', () => {
    const adjacent = getAdjacentWorkProjects('vera');
    expect(adjacent).toBeDefined();
    // vera is in the middle of 01..05, so both neighbours exist in the full set
    expect(adjacent?.previous).not.toBeNull();
    expect(adjacent?.next).not.toBeNull();
  });

  it('sorts deterministically with mock data', () => {
    const mock = [
      validEntry({ slug: 'b', index: '02', featured: false, featuredOrder: 2, published: true }),
      validEntry({ slug: 'a', index: '01', featured: true, featuredOrder: 1, published: true }),
    ];
    const published = getPublishedWorkProjects(mock as never);
    expect(published.map((p) => p.slug)).toEqual(['a', 'b']);
  });
});

describe('work collection validation', () => {
  it('rejects duplicate slugs', () => {
    const entries = [
      validEntry({ slug: 'dup', index: '01', featuredOrder: 1 }),
      validEntry({ slug: 'dup', index: '02', featuredOrder: 2 }),
    ];
    expect(() => validateWorkCollection(entries as never)).toThrow();
  });

  it('rejects duplicate index', () => {
    const entries = [
      validEntry({ slug: 'a', index: '01', featuredOrder: 1 }),
      validEntry({ slug: 'b', index: '01', featuredOrder: 2 }),
    ];
    expect(() => validateWorkCollection(entries as never)).toThrow();
  });

  it('rejects duplicate featuredOrder among featured entries', () => {
    const entries = [
      validEntry({ slug: 'a', index: '01', featured: true, featuredOrder: 1 }),
      validEntry({ slug: 'b', index: '02', featured: true, featuredOrder: 1 }),
    ];
    expect(() => validateWorkCollection(entries as never)).toThrow();
  });

  it('passes for the real collection', () => {
    expect(() => validateWorkCollection(getAllWorkProjects())).not.toThrow();
  });
});
