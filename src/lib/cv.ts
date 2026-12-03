import { resolveLanguage, type Language } from './language';

export type CvLanguage = Language;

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

/**
 * Resolves the CV document for a language.
 *
 * The CV owns no preference of its own: the former CV-only storage key is gone,
 * and the document always follows the site-wide language in `src/lib/language.ts`.
 */
export function resolveCvLanguage(value: string | null | undefined): CvLanguage {
  return resolveLanguage(value);
}
