import {
  CV_VARIANTS,
  readStoredCvLanguage,
  resolveCvLanguage,
  saveCvLanguage,
  type CvLanguage,
} from '../lib/cv';

let delegated = false;

/**
 * Applies a language to every CV control currently in the document.
 *
 * The controls are re-queried on each call because the router replaces them on
 * every navigation; only the delegated click listener is bound once.
 */
function applyLanguage(language: CvLanguage): void {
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

  saveCvLanguage(language);
}

function onDocumentClick(event: MouseEvent): void {
  const trigger = (event.target as Element | null)?.closest<HTMLElement>('[data-cv-lang]');
  if (!trigger) return;

  applyLanguage(resolveCvLanguage(trigger.dataset.cvLang));
}

export function initCv(): () => void {
  if (document.querySelectorAll('[data-cv-download]').length === 0) return () => {};

  if (!delegated) {
    document.addEventListener('click', onDocumentClick);
    delegated = true;
  }

  applyLanguage(readStoredCvLanguage());

  return () => {};
}
