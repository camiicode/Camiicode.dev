import { describe, expect, it } from 'vitest';

import { CV_VARIANTS, resolveCvLanguage } from '../../src/lib/cv';
import { DEFAULT_LANGUAGE } from '../../src/lib/language';

describe('CV language resolution', () => {
  it('follows the single site-wide default', () => {
    expect(DEFAULT_LANGUAGE).toBe('en');
    expect(resolveCvLanguage(null)).toBe('en');
    expect(resolveCvLanguage(undefined)).toBe('en');
  });

  it('accepts both supported languages', () => {
    expect(resolveCvLanguage('es')).toBe('es');
    expect(resolveCvLanguage('en')).toBe('en');
  });

  it('normalizes anything else to the default', () => {
    ['fr', 'EN', ' es', ''].forEach((value) => {
      expect(resolveCvLanguage(value)).toBe(DEFAULT_LANGUAGE);
    });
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
