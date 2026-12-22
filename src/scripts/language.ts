import {
  LANGUAGE_EVENT,
  commitLanguage,
  readStoredLanguage,
  type Language,
  type LanguageChangeDetail,
} from '../lib/language';
import { applyCvLanguage } from './cv';

/** Marks every global selector button for the active language. */
function markSelectors(language: Language): void {
  document.querySelectorAll<HTMLButtonElement>('[data-lang-option]').forEach((button) => {
    const isActive = button.dataset.langOption === language;

    button.classList.toggle('is-active', isActive);
    button.setAttribute('aria-pressed', String(isActive));
  });
}

/** Renders the preference everywhere it is visible. */
function render(language: Language): void {
  markSelectors(language);
  applyCvLanguage(language);
}

/**
 * A single delegated listener serves every language control in the document:
 * the menu selector and the CV selector write the same preference, so choosing
 * a language anywhere updates the document, both selectors and the download.
 */
function onDocumentClick(event: MouseEvent): void {
  const trigger = (event.target as Element | null)?.closest<HTMLElement>(
    '[data-lang-option], [data-cv-lang]',
  );
  if (!trigger) return;

  commitLanguage(trigger.dataset.langOption ?? trigger.dataset.cvLang);
}

function onLanguageChange(event: Event): void {
  render((event as CustomEvent<LanguageChangeDetail>).detail.language);
}

/**
 * Applies the stored preference to the current document and keeps every control
 * in sync with it. Returns the teardown the page lifecycle expects.
 */
export function initLanguage(): () => void {
  // Boot applies the preference without persisting it: a visitor who never
  // chose a language must not have the default written over their absence.
  render(readStoredLanguage());

  document.addEventListener('click', onDocumentClick);
  window.addEventListener(LANGUAGE_EVENT, onLanguageChange);

  return () => {
    document.removeEventListener('click', onDocumentClick);
    window.removeEventListener(LANGUAGE_EVENT, onLanguageChange);
  };
}
