import { describe, expect, it } from 'vitest';

import { FEATURED_PROJECTS, STUDIO_PROJECTS } from '../../src/lib/content';
import { detailPath, isValidSlug, matchDynamicRoute } from '../../src/lib/routes';

describe.each([
  ['work', FEATURED_PROJECTS],
  ['lab', STUDIO_PROJECTS],
] as const)('%s project slugs', (section, projects) => {
  it('gives every project a valid slug', () => {
    projects.forEach((project) => {
      expect(isValidSlug(project.slug), `${project.name} → ${project.slug}`).toBe(true);
    });
  });

  it('keeps slugs unique inside the section', () => {
    const slugs = projects.map((project) => project.slug);

    expect(new Set(slugs).size).toBe(slugs.length);
  });

  it('round-trips every slug through the detail route contract', () => {
    projects.forEach((project) => {
      const path = detailPath(section, project.slug);

      expect(matchDynamicRoute(path)).toEqual({ section, slug: project.slug });
    });
  });
});
