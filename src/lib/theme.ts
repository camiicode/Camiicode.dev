export type Theme = 'dark' | 'light';

/** Dispatched on `window` whenever the theme toggle changes the palette. */
export const THEME_EVENT = 'cc:themechange';

/** Storage key shared with the pre-paint boot script in `BaseLayout`. */
export const THEME_STORAGE_KEY = 'cc-theme';

export const DEFAULT_THEME: Theme = 'dark';

export interface ThemeChangeDetail {
  theme: Theme;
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

/** Reads the persisted theme. Anything but `light` falls back to dark. */
export function readStoredTheme(storage?: Storage | null): Theme {
  try {
    return resolveStorage(storage)?.getItem(THEME_STORAGE_KEY) === 'light' ? 'light' : DEFAULT_THEME;
  } catch {
    return DEFAULT_THEME;
  }
}

/** Persists the theme without throwing when storage is unavailable. */
export function saveTheme(theme: Theme, storage?: Storage | null): void {
  try {
    resolveStorage(storage)?.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    /* Storage can be unavailable in private mode. */
  }
}

/** Returns the opposite theme. */
export function nextTheme(theme: Theme): Theme {
  return theme === 'light' ? 'dark' : 'light';
}

/** Reads the theme currently applied to `<html>`. Dark is the default. */
export function getTheme(): Theme {
  if (typeof document === 'undefined') return DEFAULT_THEME;
  return document.documentElement.dataset.theme === 'light' ? 'light' : DEFAULT_THEME;
}
