import { readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

import { z } from 'astro/zod';

/**
 * Media item used by coverMedia, showcaseMedia and gallery entries.
 *
 * `src` may be a site-relative path (resolved against `public/`) or an absolute
 * URL. `alt` is mandatory so no asset ships without accessible text.
 */
export const mediaSchema = z.object({
  src: z
    .string()
    .min(1)
    .refine(
      (value) => !value.startsWith('http') || /^https?:\/\/.+/.test(value),
      'media src must be a non-empty path or a valid http(s) URL',
    ),
  alt: z.string().min(1, 'media alt text is required'),
  poster: z.string().min(1).optional(),
  type: z.enum(['image', 'video']).optional(),
});

export type WorkMedia = z.infer<typeof mediaSchema>;

/**
 * Typed schema for a single professional project case study entry.
 */
export const workSchema = z.object({
  title: z.string().min(1),
  slug: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'invalid slug format'),
  index: z.string().regex(/^[0-9]{2}$/, 'index must be a two-digit string (01-05)'),
  summary: z.string().min(1),
  category: z.string().min(1),
  year: z.number().int().min(2000),
  role: z.string().min(1),
  responsibilities: z.array(z.string().min(1)).min(1),
  technologies: z.array(z.string().min(1)).min(1, 'technologies must not be empty'),
  overview: z.string().min(1),
  challenge: z.array(z.string().min(1)).min(1, 'challenge must not be empty'),
  approach: z.object({
    discover: z.string().min(1),
    define: z.string().min(1),
    deliver: z.string().min(1),
  }),
  results: z.array(z.string().min(1)).min(1),
  impactHighlights: z.array(z.string().min(1)).optional(),
  coverMedia: mediaSchema,
  showcaseMedia: mediaSchema,
  gallery: z.array(mediaSchema),
  featured: z.boolean(),
  featuredOrder: z.number().int().min(0),
  duration: z.string().min(1).optional(),
  client: z.string().min(1).optional(),
  liveUrl: z.url().optional(),
  repoUrl: z.url().optional(),
  seo: z.object({
    title: z.string().min(1),
    description: z.string().min(1),
    canonical: z.url().optional(),
  }),
  published: z.boolean(),
  languageVariants: z.array(z.string().min(1)).optional(),
});

export type WorkProject = z.infer<typeof workSchema>;

export interface WorkAdjacent {
  previous: WorkProject | null;
  next: WorkProject | null;
}

const CONTENT_DIR = resolve(process.cwd(), 'src', 'content', 'work');

function readEntriesFromDisk(): WorkProject[] {
  const files = readdirSync(CONTENT_DIR).filter((file) => file.endsWith('.json'));
  return files.map((file) => {
    const raw = readFileSync(join(CONTENT_DIR, file), 'utf8');
    return workSchema.parse(JSON.parse(raw));
  });
}

/**
 * Returns every work entry sorted by `index` ascending.
 */
export function getAllWorkProjects(entries?: WorkProject[]): WorkProject[] {
  const source = entries ?? readEntriesFromDisk();
  return [...source].sort((a, b) => a.index.localeCompare(b.index));
}

/**
 * Returns published entries sorted by `featuredOrder` then `index`.
 */
export function getPublishedWorkProjects(entries?: WorkProject[]): WorkProject[] {
  const source = entries ?? readEntriesFromDisk();
  const published = source.filter((project) => project.published);
  return [...published].sort((a, b) => {
    if (a.featuredOrder !== b.featuredOrder) return a.featuredOrder - b.featuredOrder;
    return a.index.localeCompare(b.index);
  });
}

/**
 * Returns published and featured entries sorted by `featuredOrder`.
 */
export function getFeaturedWorkProjects(entries?: WorkProject[]): WorkProject[] {
  const source = entries ?? readEntriesFromDisk();
  const featured = source.filter((project) => project.published && project.featured);
  return [...featured].sort((a, b) => a.featuredOrder - b.featuredOrder);
}

/**
 * Returns the entry matching the given slug, if any.
 */
export function getWorkProjectBySlug(slug: string, entries?: WorkProject[]): WorkProject | undefined {
  const source = entries ?? readEntriesFromDisk();
  return source.find((project) => project.slug === slug);
}

/**
 * Resolves the previous and next published case studies by `index`.
 */
export function getAdjacentWorkProjects(slug: string, entries?: WorkProject[]): WorkAdjacent {
  const ordered = getPublishedWorkProjects(entries);
  const position = ordered.findIndex((project) => project.slug === slug);
  if (position === -1) {
    return { previous: null, next: null };
  }
  return {
    previous: position > 0 ? ordered[position - 1] : null,
    next: position < ordered.length - 1 ? ordered[position + 1] : null,
  };
}

/**
 * Returns the unique, sorted list of categories among published projects.
 */
export function getWorkCategories(entries?: WorkProject[]): string[] {
  const source = entries ?? readEntriesFromDisk();
  const categories = source
    .filter((project) => project.published)
    .map((project) => project.category);
  return [...new Set(categories)].sort((a, b) => a.localeCompare(b));
}

/**
 * Validates collection-level invariants (unique slug, index and featuredOrder).
 * Throws on the first violation.
 */
/**
 * Returns true when a media source points at a video file (.mp4 or .webm).
 */
export function isVideoSource(src: string): boolean {
  return /\.(mp4|webm)(\?|$)/i.test(src);
}

/**
 * Builds the static paths for the case study pages from published entries.
 */
export function getCaseStudyPaths(
  entries?: WorkProject[],
): { params: { slug: string }; props: { project: WorkProject } }[] {
  return getPublishedWorkProjects(entries).map((project) => ({
    params: { slug: project.slug },
    props: { project },
  }));
}

/**
 * Builds a fixed-length gallery list for a case study by cycling the project's
 * available media so Camila can drop final videos/GIFs without template edits.
 */
export function getCaseStudyGallery(project: WorkProject, count = 5): WorkMedia[] {
  const pool: WorkMedia[] = [project.showcaseMedia, ...project.gallery, project.coverMedia];
  if (pool.length === 0) return [];

  const result: WorkMedia[] = [];
  let index = 0;
  while (result.length < count) {
    result.push(pool[index % pool.length]);
    index += 1;
  }
  return result;
}

/**
 * Composes the numbered impact items from verified results and highlights.
 */
export function getCaseStudyImpactItems(project: WorkProject, limit = 4): string[] {
  return [...project.results, ...(project.impactHighlights ?? [])].slice(0, limit);
}

/**
 * Returns up to `limit` related published projects, prioritising the adjacent
 * entries and filling the rest from the published list.
 */
export function getRelatedWorkProjects(
  slug: string,
  limit = 3,
  entries?: WorkProject[],
): WorkProject[] {
  const ordered = getPublishedWorkProjects(entries);
  const adjacent = getAdjacentWorkProjects(slug, entries);

  const related: WorkProject[] = [];
  const add = (project: WorkProject | null): void => {
    if (!project || project.slug === slug || related.some((item) => item.slug === project.slug)) {
      return;
    }
    related.push(project);
  };

  add(adjacent.previous);
  add(adjacent.next);

  for (const project of ordered) {
    if (related.length >= limit) break;
    if (project.slug !== slug && !related.some((item) => item.slug === project.slug)) {
      related.push(project);
    }
  }

  return related.slice(0, limit);
}

/**
 * Builds an absolute canonical URL for a path on camiicode.dev.
 */
export function getWorkCanonicalUrl(path: string): string {
  const normalized = path.startsWith('/') ? path : `/${path}`;
  return `https://camiicode.dev${normalized}`;
}

/**
 * Builds Schema.org JSON-LD for a case study from verified collection fields.
 */
export function getCaseStudyJsonLd(project: WorkProject): Record<string, unknown> {
  const jsonLd: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': project.liveUrl ? 'SoftwareApplication' : 'CreativeWork',
    name: project.title,
    description: project.seo.description,
    author: { '@type': 'Person', name: 'Camila Fernanda' },
    keywords: project.technologies,
    url: getWorkCanonicalUrl(`/work/${project.slug}`),
  };
  if (project.liveUrl) {
    jsonLd.sameAs = [project.liveUrl];
  }
  return jsonLd;
}

/**
 * Returns up to `limit` featured (or published) projects for the 404 page.
 */
export function get404Suggestions(limit = 3, entries?: WorkProject[]): WorkProject[] {
  const featured = getFeaturedWorkProjects(entries);
  const source = featured.length > 0 ? featured : getPublishedWorkProjects(entries);
  return source.slice(0, limit);
}

export function validateWorkCollection(entries: WorkProject[]): void {
  const slugs = entries.map((entry) => entry.slug);
  const indexes = entries.map((entry) => entry.index);
  const featuredOrders = entries
    .filter((entry) => entry.featured)
    .map((entry) => entry.featuredOrder);

  if (new Set(slugs).size !== slugs.length) {
    throw new Error('duplicate work project slug');
  }
  if (new Set(indexes).size !== indexes.length) {
    throw new Error('duplicate work project index');
  }
  if (new Set(featuredOrders).size !== featuredOrders.length) {
    throw new Error('duplicate featuredOrder among featured projects');
  }
}
