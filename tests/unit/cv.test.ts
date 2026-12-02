import { beforeEach, describe, expect, it } from 'vitest';

import {
  CV_STORAGE_KEY,
  CV_VARIANTS,
  DEFAULT_CV_LANGUAGE,
  readStoredCvLanguage,
  resolveCvLanguage,
  saveCvLanguage,
} from '../../src/lib/cv';

/** Storage double whose methods always throw, as in blocked/private contexts. */
const blockedStorage = {
  getItem: () => {
    throw new Error('storage blocked');
  },
  setItem: () => {
    throw new Error('storage blocked');
  },
} as unknown as Storage;

describe('CV language selector', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('defaults to Spanish', () => {
    expect(DEFAULT_CV_LANGUAGE).toBe('es');
    expect(readStoredCvLanguage()).toBe('es');
  });

  it('restores a persisted English selection', () => {
    localStorage.setItem(CV_STORAGE_KEY, 'en');

    expect(readStoredCvLanguage()).toBe('en');
  });

  it('normalizes invalid stored values to Spanish', () => {
    localStorage.setItem(CV_STORAGE_KEY, 'fr');

    expect(readStoredCvLanguage()).toBe('es');
    expect(resolveCvLanguage(null)).toBe('es');
    expect(resolveCvLanguage(undefined)).toBe('es');
    expect(resolveCvLanguage('EN')).toBe('es');
  });

  it('persists the selected language under cc-cv-lang', () => {
    saveCvLanguage('en');

    expect(localStorage.getItem(CV_STORAGE_KEY)).toBe('en');
  });

  it('survives a blocked storage implementation', () => {
    expect(readStoredCvLanguage(blockedStorage)).toBe('es');
    expect(() => saveCvLanguage('en', blockedStorage)).not.toThrow();
  });
});

describe('CV metadata integrity', () => {
  it('exposes exactly the Spanish and English variants', () => {
    expect(Object.keys(CV_VARIANTS).sort()).toEqual(['en', 'es']);
  });

  it.each(['es', 'en'] as const)('describes the %s variant completely', (language) => {
    const variant = CV_VARIANTS[language];

    expect(variant.file.startsWith('/cv/')).toBe(true);
    expect(variant.file.endsWith('.pdf')).toBe(true);
    expect(variant.label.trim().length).toBeGreaterThan(0);
    expect(variant.ariaLabel.trim().length).toBeGreaterThan(0);
    expect(variant.ariaLabel).toContain('PDF');
    expect(variant.filename.endsWith('.pdf')).toBe(true);
    expect(variant.filename).toContain('Camila Torres');
  });

  it('points each language at a different document', () => {
    expect(CV_VARIANTS.es.file).not.toBe(CV_VARIANTS.en.file);
    expect(CV_VARIANTS.es.filename).not.toBe(CV_VARIANTS.en.filename);
  });
});
