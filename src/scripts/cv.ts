import { CV_VARIANTS, type CvLanguage } from '../lib/cv';

/**
 * Renders the CV controls for a language.
 *
 * This module holds no state and binds no listener: `src/scripts/language.ts`
 * owns the single preference and calls this on boot and on every change, after
 * re-querying the DOM because the router replaces the controls per navigation.
 */
export function applyCvLanguage(language: CvLanguage): void {
  const variant = CV_VARIANTS[language];

  document.querySelectorAll<HTMLElement>('[data-cv-download]').forEach((group) => {
    const link = group.querySelector<HTMLAnchorElement>('[data-cv-link]');
    const label = group.querySelector<HTMLElement>('[data-cv-label]');

    if (link) {
      link.href = variant.file;
      link.setAttribute('download', variant.filename);
      link.setAttribute('aria-label', variant.ariaLabel);
    }

    if (label) label.textContent = variant.label;

    group.querySelectorAll<HTMLButtonElement>('[data-cv-lang]').forEach((button) => {
      const isActive = button.dataset.cvLang === language;
      button.classList.toggle('is-active', isActive);
      button.setAttribute('aria-pressed', String(isActive));
    });
  });
}
