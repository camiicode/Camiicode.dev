import { describe, expect, it } from 'vitest';

import { FEATURED_PROJECTS, STATS, STUDIO_PROJECTS } from '../../src/lib/content';

describe('homepage content integrity', () => {
  it('lists the five featured projects', () => {
    expect(FEATURED_PROJECTS).toHaveLength(5);
  });

  it('lists the four studio projects', () => {
    expect(STUDIO_PROJECTS).toHaveLength(4);
  });

  it.each([
    ['featured', FEATURED_PROJECTS],
    ['studio', STUDIO_PROJECTS],
  ])('keeps %s projects well formed and unique', (_group, projects) => {
    const names = projects.map((project) => project.name);

    expect(new Set(names).size).toBe(names.length);

    projects.forEach((project) => {
      expect(project.name.trim()).toBe(project.name);
      expect(project.name.length).toBeGreaterThan(0);
      expect(project.meta.trim()).toBe(project.meta);
      expect(project.meta.length).toBeGreaterThan(0);
    });
  });

  it('records the studio projects delivered in the current milestone', () => {
    expect(STUDIO_PROJECTS.map((project) => project.name)).toEqual([
      'Tomanote.app',
      'Kajja',
      'Microcosm',
      'Ormma',
    ]);
  });

  it('exposes three stats with readable values', () => {
    expect(STATS).toHaveLength(3);

    STATS.forEach((stat) => {
      expect(stat.value.trim().length).toBeGreaterThan(0);
      expect(stat.label.trim().length).toBeGreaterThan(0);
    });
  });
});
