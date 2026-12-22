export type Language = 'es' | 'en';

/** Dispatched on `window` whenever the visitor changes the language. */
export const LANGUAGE_EVENT = 'cc:languagechange';

/** Storage key shared with the pre-paint boot script in `BaseLayout`. */
export const LANGUAGE_STORAGE_KEY = 'cc-lang';

/** Historical CV-only key, read once so an earlier choice is not lost. */
export const LEGACY_CV_LANGUAGE_KEY = 'cc-cv-lang';

/**
 * `milestone-0.1.10` establishes an English baseline before `v0.8.0` completes
 * the single-route i18n architecture, so English is the pre-`v0.8.0` default.
 */
export const DEFAULT_LANGUAGE: Language = 'en';

export interface LanguageChangeDetail {
  language: Language;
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

/** Normalizes arbitrary input to a supported language. */
export function resolveLanguage(value: string | null | undefined): Language {
  return value === 'es' ? 'es' : DEFAULT_LANGUAGE;
}

/**
 * Reads the persisted preference.
 *
 * The site key owns the preference; the legacy CV key is consulted only while
 * the site key is still absent, which migrates an earlier CV-only choice once.
 */
export function readStoredLanguage(storage?: Storage | null): Language {
  try {
    const store = resolveStorage(storage);
    if (!store) return DEFAULT_LANGUAGE;

    const current = store.getItem(LANGUAGE_STORAGE_KEY);
    if (current === 'es' || current === 'en') return current;

    return resolveLanguage(store.getItem(LEGACY_CV_LANGUAGE_KEY));
  } catch {
    return DEFAULT_LANGUAGE;
  }
}

/** Persists the preference without throwing when storage is unavailable. */
export function saveLanguage(language: Language, storage?: Storage | null): void {
  try {
    resolveStorage(storage)?.setItem(LANGUAGE_STORAGE_KEY, language);
  } catch {
    /* Storage can be unavailable in private mode. */
  }
}

/**
 * Applies a language to `<html>` as both `lang` and `data-lang`.
 *
 * `lang` is what assistive technology reads; `data-lang` is the styling hook,
 * because `:lang()` cannot match a value that is also the document language.
 */
export function applyLanguageAttributes(
  language: Language,
  root?: HTMLElement | null,
): Language {
  const target = root ?? (typeof document === 'undefined' ? null : document.documentElement);

  if (target) {
    target.lang = language;
    target.dataset.lang = language;
  }

  return language;
}

/**
 * Applies the stored preference to the document root and returns it.
 *
 * The inline boot script in `BaseLayout` only runs for the first document and
 * Astro does not copy `<html>` attributes when it swaps pages, so every view
 * transition has to restore the language explicitly before the page paints.
 * This never writes storage: boot must not persist a default the visitor
 * has not chosen.
 */
export function applyStoredLanguage(root?: HTMLElement | null): Language {
  return applyLanguageAttributes(readStoredLanguage(), root);
}

/** Reads the language currently applied to `<html>`. */
export function getLanguage(): Language {
  if (typeof document === 'undefined') return DEFAULT_LANGUAGE;

  const root = document.documentElement;
  return resolveLanguage(root.dataset.lang ?? root.lang);
}

/** Returns the other language. */
export function nextLanguage(language: Language): Language {
  return language === 'es' ? 'en' : 'es';
}

/**
 * Applies, persists and announces a language change.
 *
 * This is the only writer: every control (menu selector, CV selector) goes
 * through it, so the document, the storage and the subscribers cannot drift.
 */
export function commitLanguage(
  value: string | null | undefined,
  storage?: Storage | null,
): Language {
  const next = resolveLanguage(value);

  applyLanguageAttributes(next);
  saveLanguage(next, storage);

  if (typeof window !== 'undefined') {
    window.dispatchEvent(
      new CustomEvent<LanguageChangeDetail>(LANGUAGE_EVENT, { detail: { language: next } }),
    );
  }

  return next;
}
