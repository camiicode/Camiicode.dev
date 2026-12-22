import { isValidSlug } from './routes';

/** Sections that morph a listing card into a detail heading. */
export type SharedElementSection = 'work' | 'lab';

/**
 * The `view-transition-name` shared by a project card and its detail heading.
 *
 * Names are global to the document, so they are namespaced by section to keep
 * `work/tomanote` and `lab/tomanote` from colliding when both exist.
 */
export function projectViewTransitionName(section: SharedElementSection, slug: string): string {
  if (!isValidSlug(slug)) {
    throw new Error(`Invalid slug for a view transition name: ${slug}`);
  }

  return `${section}-${slug}`;
}
