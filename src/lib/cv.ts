export type CvLanguage = 'es' | 'en';

/** Storage key holding the visitor's preferred CV language. */
export const CV_STORAGE_KEY = 'cc-cv-lang';

export const DEFAULT_CV_LANGUAGE: CvLanguage = 'es';

export interface CvVariant {
  /** Public path of the PDF. */
  file: string;
  /** Visible call-to-action label. */
  label: string;
  /** Accessible name for the download link. */
  ariaLabel: string;
  /** Human-readable file name used by the `download` attribute. */
  filename: string;
}

export const CV_VARIANTS: Record<CvLanguage, CvVariant> = {
  es: {
    file: '/cv/Hoja%20de%20Vida%20-%20Camila%20Torres.pdf',
    label: 'Descargar CV',
    ariaLabel: 'Descargar hoja de vida en español (PDF)',
    filename: 'Hoja de Vida - Camila Torres.pdf',
  },
  en: {
    file: '/cv/Curriculum%20Vitae%20-%20Camila%20Torres.pdf',
    label: 'Download CV',
    ariaLabel: 'Download resume in English (PDF)',
    filename: 'Curriculum Vitae - Camila Torres.pdf',
  },
};

/** Resolves the storage implementation, tolerating browsers that block it. */
function resolveStorage(storage?: Storage | null): Storage | null {
  if (storage !== undefined) return storage;

  try {
    return typeof localStorage === 'undefined' ? null : localStorage;
  } catch {
    return null;
  }
}

/** Normalizes arbitrary input to a supported CV language. */
export function resolveCvLanguage(value: string | null | undefined): CvLanguage {
  return value === 'en' ? 'en' : DEFAULT_CV_LANGUAGE;
}

/** Reads the persisted CV language, defaulting to Spanish. */
export function readStoredCvLanguage(storage?: Storage | null): CvLanguage {
  try {
    return resolveCvLanguage(resolveStorage(storage)?.getItem(CV_STORAGE_KEY));
  } catch {
    return DEFAULT_CV_LANGUAGE;
  }
}

/** Persists the CV language without throwing when storage is unavailable. */
export function saveCvLanguage(language: CvLanguage, storage?: Storage | null): void {
  try {
    resolveStorage(storage)?.setItem(CV_STORAGE_KEY, language);
  } catch {
    /* Storage can be unavailable in private mode. */
  }
}
