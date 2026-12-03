import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { afterEach, describe, expect, it } from 'vitest';

import { CV_VARIANTS, resolveCvLanguage } from '../../src/lib/cv';
import {
  DEFAULT_LANGUAGE,
  LANGUAGE_EVENT,
  LANGUAGE_STORAGE_KEY,
  LEGACY_CV_LANGUAGE_KEY,
  applyLanguageAttributes,
  applyStoredLanguage,
  commitLanguage,
  getLanguage,
  nextLanguage,
  readStoredLanguage,
  resolveLanguage,
  saveLanguage,
  type Language,
  type LanguageChangeDetail,
} from '../../src/lib/language';

const ROOT = process.cwd();
const read = (path: string): string => readFileSync(join(ROOT, path), 'utf8');

/** Storage double whose methods always throw, as in blocked/private contexts. */
const blockedStorage = {
  getItem: () => {
    throw new Error('storage blocked');
  },
  setItem: () => {
    throw new Error('storage blocked');
  },
} as unknown as Storage;

afterEach(() => {
  localStorage.clear();
  document.documentElement.lang = 'en';
  document.documentElement.dataset.lang = 'en';
});

describe('language preference store', () => {
  it('defaults to the English baseline under the single site key', () => {
    expect(DEFAULT_LANGUAGE).toBe('en');
    expect(LANGUAGE_STORAGE_KEY).toBe('cc-lang');
    expect(readStoredLanguage()).toBe('en');
  });

  it('restores a persisted Spanish preference', () => {
    localStorage.setItem(LANGUAGE_STORAGE_KEY, 'es');

    expect(readStoredLanguage()).toBe('es');
  });

  it('accepts only the two supported languages', () => {
    expect(resolveLanguage('es')).toBe('es');
    expect(resolveLanguage('en')).toBe('en');

    ['fr', 'EN', ' es', '', null, undefined].forEach((value) => {
      expect(resolveLanguage(value)).toBe('en');
    });
  });

  it('normalizes an invalid stored value', () => {
    localStorage.setItem(LANGUAGE_STORAGE_KEY, 'fr');

    expect(readStoredLanguage()).toBe('en');
  });

  it('migrates the legacy CV key only while the site key is absent', () => {
    localStorage.setItem(LEGACY_CV_LANGUAGE_KEY, 'es');

    expect(readStoredLanguage()).toBe('es');

    localStorage.setItem(LANGUAGE_STORAGE_KEY, 'en');

    expect(readStoredLanguage()).toBe('en');
  });

  it('survives a blocked storage implementation', () => {
    expect(readStoredLanguage(blockedStorage)).toBe('en');
    expect(() => saveLanguage('es', blockedStorage)).not.toThrow();
  });

  it('persists under cc-lang and never writes a second language key', () => {
    saveLanguage('es');

    expect(localStorage.getItem(LANGUAGE_STORAGE_KEY)).toBe('es');
    expect(localStorage.getItem(LEGACY_CV_LANGUAGE_KEY)).toBeNull();
  });

  it('alternates between the two languages', () => {
    expect(nextLanguage('es')).toBe('en');
    expect(nextLanguage('en')).toBe('es');
  });
});

describe('document attributes', () => {
  it('writes both lang and data-lang', () => {
    applyLanguageAttributes('es', document.documentElement);

    expect(document.documentElement.lang).toBe('es');
    expect(document.documentElement.dataset.lang).toBe('es');
  });

  it('applies the stored preference', () => {
    localStorage.setItem(LANGUAGE_STORAGE_KEY, 'es');

    expect(applyStoredLanguage(document.documentElement)).toBe('es');
    expect(document.documentElement.lang).toBe('es');
    expect(document.documentElement.dataset.lang).toBe('es');
  });

  it('reads back the language applied to the document', () => {
    applyLanguageAttributes('es');

    expect(getLanguage()).toBe('es');
  });

  it('falls back to the default when the document carries nothing', () => {
    document.documentElement.removeAttribute('lang');
    document.documentElement.removeAttribute('data-lang');

    expect(getLanguage()).toBe('en');
  });
});

describe('commitLanguage', () => {
  it('applies, persists and announces the change once', () => {
    const seen: Language[] = [];
    const listener = (event: Event): void => {
      seen.push((event as CustomEvent<LanguageChangeDetail>).detail.language);
    };

    window.addEventListener(LANGUAGE_EVENT, listener);
    expect(commitLanguage('es')).toBe('es');
    window.removeEventListener(LANGUAGE_EVENT, listener);

    expect(seen).toEqual(['es']);
    expect(localStorage.getItem(LANGUAGE_STORAGE_KEY)).toBe('es');
    expect(document.documentElement.lang).toBe('es');
    expect(document.documentElement.dataset.lang).toBe('es');
  });

  it('rejects an unsupported language instead of persisting it', () => {
    expect(commitLanguage('fr')).toBe('en');
    expect(localStorage.getItem(LANGUAGE_STORAGE_KEY)).toBe('en');
  });

  it('writes nothing and announces nothing at boot', () => {
    const seen: Language[] = [];
    const listener = (event: Event): void => {
      seen.push((event as CustomEvent<LanguageChangeDetail>).detail.language);
    };

    window.addEventListener(LANGUAGE_EVENT, listener);
    applyStoredLanguage();
    window.removeEventListener(LANGUAGE_EVENT, listener);

    expect(seen).toHaveLength(0);
    expect(localStorage.getItem(LANGUAGE_STORAGE_KEY)).toBeNull();
  });
});

describe('pre-paint restoration', () => {
  const layout = (): string => read('src/layouts/BaseLayout.astro');

  it('declares both language attributes on the root element', () => {
    expect(layout()).toMatch(/<html[^>]*lang="en"/);
    expect(layout()).toMatch(/<html[^>]*data-lang="en"/);
  });

  it('resolves the stored preference before paint with the shared key and default', () => {
    const source = layout();

    expect(source).toContain(`localStorage.getItem('${LANGUAGE_STORAGE_KEY}')`);
    expect(source).toContain(LEGACY_CV_LANGUAGE_KEY);
    expect(source).toContain("dataset.lang");
    expect(source).toMatch(/=== 'es' \? 'es' : 'en'/);
  });

  it('restores the language after every swap alongside the theme', () => {
    const app = read('src/scripts/app.ts');

    expect(app).toContain('astro:after-swap');
    expect(app).toContain('applyStoredLanguage');
    expect(app).toContain('applyStoredTheme');
  });

  it('boots the language controller in the page lifecycle', () => {
    expect(read('src/scripts/app.ts')).toContain('initLanguage');
  });
});

describe('one preference across the site', () => {
  it('keeps the CV free of its own storage and rules', () => {
    const cv = read('src/lib/cv.ts');

    expect(cv).not.toMatch(/localStorage/);
    expect(cv).not.toContain(LEGACY_CV_LANGUAGE_KEY);
    expect(cv).not.toMatch(/CV_STORAGE_KEY|readStoredCvLanguage|saveCvLanguage/);
  });

  it('resolves the CV document through the shared rules', () => {
    expect(resolveCvLanguage('es')).toBe('es');
    expect(resolveCvLanguage('en')).toBe('en');
    expect(resolveCvLanguage('fr')).toBe(DEFAULT_LANGUAGE);
    expect(Object.keys(CV_VARIANTS).sort()).toEqual(['en', 'es']);
  });

  it('binds both the menu selector and the CV selector to the one store', () => {
    const script = read('src/scripts/language.ts');

    expect(script).toContain('commitLanguage');
    expect(script).toContain('data-lang-option');
    expect(script).toContain('data-cv-lang');
    expect(script).toContain('LANGUAGE_EVENT');
    expect(script, 'language.ts must not boot on import').not.toMatch(/^init\w+\(\);$/m);
  });

  it('leaves the menu without a language store of its own', () => {
    const menu = read('src/scripts/menu.ts');

    expect(menu).not.toContain(LANGUAGE_STORAGE_KEY);
    expect(menu).not.toContain('LANGUAGE_STORAGE_KEY');
  });

  it('exposes a keyboard-operable selector with a pressed state', () => {
    const menu = read('src/components/astro/Menu.astro');

    expect(menu).toContain('data-lang-option');
    expect(menu).toContain('aria-pressed');
    expect(menu).toMatch(/<button[^>]*type="button"/);
  });

  it('renders the CV in the default language so no choice is needed to see it', () => {
    const component = read('src/components/astro/CvDownload.astro');

    expect(component).toContain(CV_VARIANTS.en.label);
    expect(component).toContain(CV_VARIANTS.en.file);
  });
});

describe('project constraints', () => {
  it('introduces no max-width media query', () => {
    expect(read('src/styles/global.css')).not.toMatch(/@media[^{]*max-width/);
  });

  it('keeps the prohibited brand string out', () => {
    [
      'src/lib/language.ts',
      'src/scripts/language.ts',
      'src/lib/cv.ts',
      'src/scripts/cv.ts',
      'src/components/astro/Menu.astro',
    ].forEach((path) => {
      expect(read(path).toLowerCase(), path).not.toContain('mixxy');
    });
  });
});
