import {
  CV_VARIANTS,
  readStoredCvLanguage,
  resolveCvLanguage,
  saveCvLanguage,
  type CvLanguage,
} from '../lib/cv';

const groups = Array.from(document.querySelectorAll<HTMLElement>('[data-cv-download]'));

if (groups.length > 0) {
  const applyLanguage = (language: CvLanguage): void => {
    const variant = CV_VARIANTS[language];

    groups.forEach((group) => {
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
  };

  applyLanguage(readStoredCvLanguage());

  document.addEventListener('click', (event) => {
    const trigger = (event.target as Element | null)?.closest<HTMLElement>('[data-cv-lang]');
    if (!trigger) return;

    applyLanguage(resolveCvLanguage(trigger.dataset.cvLang));
  });
}
