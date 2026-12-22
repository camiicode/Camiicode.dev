import {
  THEME_EVENT,
  ThemePreferenceController,
  type Theme,
  type ThemeChangeDetail,
  type ThemePreference,
} from '../lib/theme';

/** Palette behind `meta[name="theme-color"]`, matching the CSS tokens. */
const META_COLORS: Readonly<Record<Theme, string>> = {
  dark: '#191028',
  light: '#ece5f0',
};

function markOptions(preference: ThemePreference): void {
  document.querySelectorAll<HTMLInputElement>('[data-theme-option]').forEach((input) => {
    input.checked = input.value === preference;
  });
}

function syncMeta(theme: Theme): void {
  const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');

  if (meta) meta.setAttribute('content', META_COLORS[theme]);
}

function render(theme: Theme, preference: ThemePreference): void {
  markOptions(preference);
  syncMeta(theme);
}

/**
 * One controller per session: the media query listener belongs to the document,
 * not to a page, so navigating between routes never stacks a second one.
 */
const controller = new ThemePreferenceController({ onChange: render });

function onDocumentChange(event: Event): void {
  const input = (event.target as Element | null)?.closest<HTMLInputElement>('[data-theme-option]');
  if (!input) return;

  controller.select(input.value);
}

function onThemeChange(event: Event): void {
  const { theme, preference } = (event as CustomEvent<ThemeChangeDetail>).detail;

  render(theme, preference);
}

/**
 * Applies the stored preference to the current document and keeps every control
 * in sync with it. Returns the teardown the page lifecycle expects.
 */
export function initTheme(): () => void {
  render(controller.apply(), controller.preference);

  document.addEventListener('change', onDocumentChange);
  window.addEventListener(THEME_EVENT, onThemeChange);

  return () => {
    document.removeEventListener('change', onDocumentChange);
    window.removeEventListener(THEME_EVENT, onThemeChange);
  };
}

window.__ccTheme = {
  snapshot: () => ({
    preference: controller.preference,
    theme: controller.theme,
    listening: controller.listening,
  }),
};
