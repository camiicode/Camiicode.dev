/**
 * Single source of truth for the public URL structure.
 *
 * Every page, navigation entry and test resolves paths through this module so
 * the route architecture is defined once instead of being repeated as string
 * literals across components. Paths are lowercase kebab-case, slash-prefixed
 * and declared without a trailing slash; `normalizePath` accepts any equivalent
 * spelling a browser may send.
 */

export const SITE_URL = 'https://camiicode.dev';

export const ROUTES = {
  home: '/',
  work: '/work',
  lab: '/lab',
  about: '/about',
  resume: '/resume',
  blog: '/blog',
  contact: '/contact',
} as const;

export type RouteId = keyof typeof ROUTES;

export const ROUTE_IDS = Object.keys(ROUTES) as RouteId[];

/** Sections whose content lives at `/{section}/{slug}`. */
export const DYNAMIC_SECTIONS = ['work', 'lab', 'blog'] as const;

export type DynamicSection = (typeof DYNAMIC_SECTIONS)[number];

export interface RouteMatch {
  section: DynamicSection;
  slug: string;
}

export interface NavItem {
  id: RouteId;
  href: string;
  label: string;
}

const NAV_LABELS: Record<RouteId, string> = {
  home: 'Inicio',
  work: 'Trabajo',
  lab: 'LAB',
  about: 'Sobre mí',
  resume: 'CV',
  blog: 'Blog',
  contact: 'Contacto',
};

export const NAV_ITEMS: readonly NavItem[] = ROUTE_IDS.map((id) => ({
  id,
  href: ROUTES[id],
  label: NAV_LABELS[id],
}));

const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/**
 * Collapses a request path into its canonical form: strips the query string and
 * hash, guarantees a leading slash, removes duplicate and trailing slashes and
 * maps the empty path to `/`. Case is preserved because routes are case-sensitive.
 */
export function normalizePath(path: string): string {
  const [pathname = ''] = path.split(/[?#]/);
  const segments = pathname.split('/').filter(Boolean);

  return segments.length === 0 ? '/' : `/${segments.join('/')}`;
}

export function isDynamicSection(value: string): value is DynamicSection {
  return (DYNAMIC_SECTIONS as readonly string[]).includes(value);
}

export function isValidSlug(slug: string): boolean {
  return SLUG_PATTERN.test(slug);
}

/** Resolves a static route path to its identifier, or `null`. */
export function resolveRoute(path: string): RouteId | null {
  const normalized = normalizePath(path);

  return ROUTE_IDS.find((id) => ROUTES[id] === normalized) ?? null;
}

/** Resolves `/{section}/{slug}` into its parts, or `null` when it is not a detail route. */
export function matchDynamicRoute(path: string): RouteMatch | null {
  const segments = normalizePath(path).split('/').filter(Boolean);

  if (segments.length !== 2) return null;

  const [section, slug] = segments as [string, string];

  if (!isDynamicSection(section) || !isValidSlug(slug)) return null;

  return { section, slug };
}

/**
 * True when a path belongs to the public architecture: either a static route or
 * a well-formed detail route. Whether the content behind a detail route exists
 * is a content question answered by the page itself.
 */
export function isKnownPath(path: string): boolean {
  return resolveRoute(path) !== null || matchDynamicRoute(path) !== null;
}

/**
 * The navigation entry that owns a path: the route itself when it matches, or
 * the section that owns a detail route. Unknown paths own no entry, so a 404
 * page never highlights a destination it does not belong to.
 */
export function activeNavId(path: string): RouteId | null {
  const routeId = resolveRoute(path);
  if (routeId) return routeId;

  return matchDynamicRoute(path)?.section ?? null;
}

export function isNavItemActive(path: string, id: RouteId): boolean {
  return activeNavId(path) === id;
}

/**
 * The `aria-current` value for a navigation entry: `page` when the entry is the
 * document being displayed, `true` when the document belongs to its section.
 */
export function ariaCurrentValue(path: string, id: RouteId): 'page' | 'true' | undefined {
  if (!isNavItemActive(path, id)) return undefined;

  return resolveRoute(path) === id ? 'page' : 'true';
}

/**
 * Builds a detail path, refusing to emit a broken link. Invalid slugs are a
 * programming error, not a user input case, so they throw instead of returning
 * a path that would 404.
 */
export function detailPath(section: DynamicSection, slug: string): string {
  if (!isDynamicSection(section)) {
    throw new Error(`Unknown dynamic section: ${section}`);
  }

  if (!isValidSlug(slug)) {
    throw new Error(`Invalid slug for section "${section}": ${slug}`);
  }

  return `${ROUTES[section]}/${slug}`;
}
