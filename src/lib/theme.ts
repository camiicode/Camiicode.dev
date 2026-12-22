export type Theme = 'light' | 'dark';

/** What the visitor chose: an explicit palette, or to follow the OS. */
export type ThemePreference = Theme | 'system';

/** Dispatched on `window` whenever the preference or the resolved palette changes. */
export const THEME_EVENT = 'cc:themechange';

/** Storage key shared with the pre-paint boot script in `BaseLayout`. */
export const THEME_STORAGE_KEY = 'cc-theme';

/** The media query System resolves against. */
export const SYSTEM_THEME_QUERY = '(prefers-color-scheme: dark)';

/** Palette used when no preference is stored and the OS cannot be read. */
export const DEFAULT_THEME: Theme = 'dark';

/** A first visit follows the operating system. */
export const DEFAULT_THEME_PREFERENCE: ThemePreference = 'system';

export interface ThemeChangeDetail {
  theme: Theme;
  preference: ThemePreference;
}

/** Read-only surface used by the theme E2E suite to count media listeners. */
export interface ThemeAuditSnapshot {
  preference: ThemePreference;
  theme: Theme;
  listening: boolean;
}

declare global {
  interface Window {
    __ccTheme?: { snapshot: () => ThemeAuditSnapshot };
  }
}

/** Resolves the storage implementation, tolerating browsers that block it. */
function resolveStorage(storage?: Storage | null): Storage | null {
  if (storage !== undefined) return storage;

  try {
    return typeof localStorage === 'undefined' ? null : localStorage;
  } catch {
    return null;
  }
}

/** Normalizes arbitrary input to a supported preference; unknown means System. */
export function resolveThemePreference(value: string | null | undefined): ThemePreference {
  return value === 'light' || value === 'dark' || value === 'system'
    ? value
    : DEFAULT_THEME_PREFERENCE;
}

/**
 * Reads the persisted preference.
 *
 * Stored `light` and `dark` values predate the three-way model and keep working;
 * anything unrecognized falls back to System rather than pinning a palette.
 */
export function readStoredPreference(storage?: Storage | null): ThemePreference {
  try {
    return resolveThemePreference(resolveStorage(storage)?.getItem(THEME_STORAGE_KEY));
  } catch {
    return DEFAULT_THEME_PREFERENCE;
  }
}

/** Persists the preference without throwing when storage is unavailable. */
export function savePreference(preference: ThemePreference, storage?: Storage | null): void {
  try {
    resolveStorage(storage)?.setItem(THEME_STORAGE_KEY, preference);
  } catch {
    /* Storage can be unavailable in private mode. */
  }
}

/**
 * Reads the operating system preference.
 *
 * A browser without `matchMedia` keeps the historical dark palette, so an
 * unsupported environment never paints a different first frame than before.
 */
export function systemPrefersDark(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return DEFAULT_THEME === 'dark';
  }

  try {
    return window.matchMedia(SYSTEM_THEME_QUERY).matches;
  } catch {
    return DEFAULT_THEME === 'dark';
  }
}

/** Resolves the palette a preference paints, given the current OS preference. */
export function resolveTheme(preference: ThemePreference, prefersDark: boolean): Theme {
  if (preference === 'system') return prefersDark ? 'dark' : 'light';

  return preference;
}

/**
 * Writes both attributes to the document root and returns the palette.
 *
 * `data-theme` is the resolved palette the stylesheet reads; `data-theme-preference`
 * records the three-way selection, so System stays identifiable while its
 * resolved palette changes with the operating system.
 */
export function applyThemePreference(
  preference: ThemePreference,
  prefersDark: boolean,
  root?: HTMLElement | null,
): Theme {
  const theme = resolveTheme(preference, prefersDark);
  const target = root ?? (typeof document === 'undefined' ? null : document.documentElement);

  if (target) {
    target.dataset.theme = theme;
    target.dataset.themePreference = preference;
  }

  return theme;
}

/**
 * Applies the stored preference to the document root and returns the palette.
 *
 * The inline boot script in `BaseLayout` only runs for the first document, and
 * Astro does not copy `<html>` attributes when it swaps pages, so every view
 * transition has to restore the theme explicitly before the new page paints.
 * This never writes storage: boot must not persist a choice the visitor has
 * not made.
 */
export function applyStoredTheme(
  root?: HTMLElement | null,
  prefersDark: boolean = systemPrefersDark(),
): Theme {
  return applyThemePreference(readStoredPreference(), prefersDark, root);
}

/** Reads the three-way selection from `<html>`; System is the default. */
export function getThemePreference(root?: HTMLElement | null): ThemePreference {
  const target = root ?? (typeof document === 'undefined' ? null : document.documentElement);

  return resolveThemePreference(target?.dataset.themePreference);
}

/** Reads the palette currently applied to `<html>`. Dark is the default. */
export function getTheme(): Theme {
  if (typeof document === 'undefined') return DEFAULT_THEME;

  return document.documentElement.dataset.theme === 'light' ? 'light' : DEFAULT_THEME;
}

function announce(theme: Theme, preference: ThemePreference): void {
  if (typeof window === 'undefined') return;

  window.dispatchEvent(
    new CustomEvent<ThemeChangeDetail>(THEME_EVENT, { detail: { theme, preference } }),
  );
}

export interface ThemeControllerOptions {
  storage?: Storage | null;
  /** Media query factory, injected by tests; defaults to `window.matchMedia`. */
  mediaQuery?: (query: string) => MediaQueryList | null;
  onChange?: (theme: Theme, preference: ThemePreference) => void;
}

type MediaListener = (event: MediaQueryListEvent) => void;

/**
 * Owns the preference and the `prefers-color-scheme` subscription.
 *
 * The listener exists only while System is selected, and attaching is
 * idempotent: selecting System repeatedly, or re-applying across view
 * transitions, can never stack a second listener on the same document.
 */
export class ThemePreferenceController {
  private current: ThemePreference;
  private media: MediaQueryList | null = null;
  private attached = false;
  private readonly storage: Storage | null | undefined;
  private readonly mediaQuery: ((query: string) => MediaQueryList | null) | undefined;
  private readonly onChange: ThemeControllerOptions['onChange'];

  constructor(options: ThemeControllerOptions = {}) {
    this.storage = options.storage;
    this.mediaQuery = options.mediaQuery;
    this.onChange = options.onChange;
    this.current = readStoredPreference(options.storage);
  }

  get preference(): ThemePreference {
    return this.current;
  }

  get theme(): Theme {
    return resolveTheme(this.current, this.prefersDark());
  }

  get listening(): boolean {
    return this.attached;
  }

  /** Applies the current preference to the document and syncs the listener. */
  apply(): Theme {
    const theme = applyThemePreference(this.current, this.prefersDark());

    this.syncListener();

    return theme;
  }

  /** Resolves, applies, persists and announces a new selection. */
  select(value: string | null | undefined): ThemePreference {
    this.current = resolveThemePreference(value);

    const theme = this.apply();
    savePreference(this.current, this.storage);
    this.onChange?.(theme, this.current);
    announce(theme, this.current);

    return this.current;
  }

  /** Removes the media query listener. Safe to call more than once. */
  destroy(): void {
    this.detach();
  }

  private prefersDark(): boolean {
    const media = this.query();

    return media ? media.matches : systemPrefersDark();
  }

  private query(): MediaQueryList | null {
    if (this.mediaQuery) return this.mediaQuery(SYSTEM_THEME_QUERY);

    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return null;

    try {
      return window.matchMedia(SYSTEM_THEME_QUERY);
    } catch {
      return null;
    }
  }

  private syncListener(): void {
    if (this.current !== 'system') {
      this.detach();
      return;
    }

    if (this.attached) return;

    const media = this.query();
    if (!media) return;

    if (typeof media.addEventListener !== 'function') return;

    this.media = media;
    media.addEventListener('change', this.onSystemChange);
    this.attached = true;
  }

  private detach(): void {
    if (!this.attached || !this.media) return;

    const media = this.media;

    if (typeof media.removeEventListener === 'function') {
      media.removeEventListener('change', this.onSystemChange);
    }

    this.media = null;
    this.attached = false;
  }

  private readonly onSystemChange: MediaListener = (): void => {
    if (this.current !== 'system') return;

    const theme = applyThemePreference(this.current, this.media?.matches ?? this.prefersDark());

    this.onChange?.(theme, this.current);
    announce(theme, this.current);
  };
}
