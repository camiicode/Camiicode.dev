import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

import {
  getCaseStudyJsonLd,
  getWorkCanonicalUrl,
  get404Suggestions,
  getWorkProjectBySlug,
} from '../../src/lib/work';

const ROOT = process.cwd();
const read = (path: string): string => readFileSync(join(ROOT, path), 'utf8');

describe('work SEO helpers', () => {
  it('builds canonical URLs from the site origin', () => {
    expect(getWorkCanonicalUrl('/work')).toBe('https://camiicode.dev/work');
    expect(getWorkCanonicalUrl('/work/kajja')).toBe('https://camiicode.dev/work/kajja');
    expect(getWorkCanonicalUrl('work/tomanote')).toBe('https://camiicode.dev/work/tomanote');
  });

  it('generates valid JSON-LD for a case study', () => {
    const project = getWorkProjectBySlug('kajja')!;
    const jsonLd = getCaseStudyJsonLd(project);
    expect(jsonLd['@context']).toBe('https://schema.org');
    expect(['CreativeWork', 'SoftwareApplication']).toContain(jsonLd['@type']);
    expect(jsonLd.name).toBe(project.title);
    expect(jsonLd.description).toBe(project.seo.description);
    expect(jsonLd.author).toEqual({ '@type': 'Person', name: 'Camila Fernanda' });
    expect(Array.isArray(jsonLd.keywords)).toBe(true);
    project.technologies.forEach((tech) => {
      expect((jsonLd.keywords as string[]).join(' ')).toContain(tech);
    });
    expect(jsonLd.url).toBe('https://camiicode.dev/work/kajja');
    expect(jsonLd.sameAs).toContain('https://kajja.online');
  });

  it('omits sameAs when no verified live URL exists', () => {
    const project = getWorkProjectBySlug('vera')!;
    const jsonLd = getCaseStudyJsonLd(project);
    expect(jsonLd.sameAs).toBeUndefined();
  });

  it('does not fabricate ratings or metrics', () => {
    const project = getWorkProjectBySlug('tomanote')!;
    const jsonLd = getCaseStudyJsonLd(project);
    expect(jsonLd).not.toHaveProperty('aggregateRating');
    expect(jsonLd).not.toHaveProperty('review');
    expect(jsonLd).not.toHaveProperty('ratingValue');
  });
});

describe('404 suggestions', () => {
  it('returns at most three featured or published projects', () => {
    const suggestions = get404Suggestions(3);
    expect(suggestions.length).toBeGreaterThan(0);
    expect(suggestions.length).toBeLessThanOrEqual(3);
    suggestions.forEach((project) => {
      expect(project.published).toBe(true);
    });
  });
});

describe('work SEO page source', () => {
  const workPage = read('src/pages/work/index.astro');
  const casePage = read('src/pages/work/[slug].astro');
  const baseLayout = read('src/layouts/BaseLayout.astro');

  it('work listing passes a unique title and description', () => {
    expect(workPage).toContain('title="Work — Camiicode"');
    expect(workPage).toContain('description=');
  });

  it('case study page uses seo fields for title and description', () => {
    expect(casePage).toContain('project.seo.title');
    expect(casePage).toContain('project.seo.description');
  });

  it('case study page passes a canonical URL', () => {
    expect(casePage).toContain('canonical=');
    expect(baseLayout).toContain('rel="canonical"');
  });

  it('case study page passes Open Graph data', () => {
    expect(casePage).toContain('ogImage=');
    expect(baseLayout).toContain('og:title');
    expect(baseLayout).toContain('og:description');
    expect(baseLayout).toContain('og:url');
    expect(baseLayout).toContain('og:type');
    expect(baseLayout).toContain('og:image');
  });

  it('case study page emits Twitter card tags', () => {
    expect(baseLayout).toContain('twitter:card');
  });

  it('case study page emits JSON-LD', () => {
    expect(casePage).toContain('jsonLd=');
    expect(baseLayout).toContain('application/ld+json');
  });
});

describe('404 page source', () => {
  const page = read('src/pages/404.astro');

  it('uses native color tokens', () => {
    expect(page).toContain('--cc-primary-dark');
  });

  it('renders a 404 indicator', () => {
    expect(page).toContain('404');
  });

  it('provides actions to /work and /', () => {
    expect(page).toContain('ROUTES.work');
    expect(page).toContain('ROUTES.home');
  });

  it('includes featured or published project suggestions', () => {
    expect(page).toContain('get404Suggestions');
  });

  it('sets a noindex directive', () => {
    expect(page).toContain('noindex');
  });

  it('wires the custom cursor view hook', () => {
    expect(page).toContain('data-cursor="view"');
  });

  it('uses min-width media queries only', () => {
    expect(page).not.toMatch(/@media[^{]*max-width/);
  });

  it('contains no prohibited brand string', () => {
    expect(page.toLowerCase()).not.toContain('mixxy');
  });
});
