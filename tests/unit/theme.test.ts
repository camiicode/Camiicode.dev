import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { afterEach, describe, expect, it, vi } from 'vitest';

import {
  DEFAULT_THEME,
  DEFAULT_THEME_PREFERENCE,
  SYSTEM_THEME_QUERY,
  THEME_EVENT,
  THEME_STORAGE_KEY,
  ThemePreferenceController,
  applyStoredTheme,
  applyThemePreference,
  getThemePreference,
  readStoredPreference,
  resolveTheme,
  resolveThemePreference,
  savePreference,
  type Theme,
  type ThemeChangeDetail,
  type ThemePreference,
} from '../../src/lib/theme';

/** Storage double whose methods always throw, as in blocked/private contexts. */
const blockedStorage = {
  getItem: () => {
    throw new Error('storage blocked');
  },
  setItem: () => {
    throw new Error('storage blocked');
  },
} as unknown as Storage;

/** Minimal `Storage` view used by the pre-paint script harness. */
function storageWith(stored: string | null): Storage {
  return {
    getItem: (key: string) => (key === THEME_STORAGE_KEY ? stored : null),
    setItem: () => {},
    removeItem: () => {},
    clear: () => {},
    key: () => null,
    length: stored === null ? 0 : 1,
  } as Storage;
}

/**
 * The inline boot script has to stay dependency-free, so it cannot import the
 * runtime resolver. Reading it from the layout and running it against the same
 * inputs is the only way to prove the two never drift.
 */
function readBootScript(): string {
  const layout = readFileSync(join(process.cwd(), 'src/layouts/BaseLayout.astro'), 'utf8');
  const scripts = [...layout.matchAll(/<script is:inline>([\s\S]*?)<\/script>/g)].map(
    (match) => match[1],
  );
  const boot = scripts.find((script) => script.includes(THEME_STORAGE_KEY));

  if (!boot) throw new Error('BaseLayout.astro must ship a pre-paint theme script');

  return boot;
}

/** Runs the pre-paint script as the browser would, before any module loads. */
function runBootScript(stored: string | null, prefersDark: boolean | null): void {
  const mediaWindow =
    prefersDark === null
      ? {}
      : {
          matchMedia: (query: string) => ({ matches: prefersDark, media: query }) as MediaQueryList,
        };

  new Function(
    'window',
    'localStorage',
    'document',
    readBootScript(),
  )(mediaWindow, storageWith(stored), document);
}

interface MediaDouble {
  matches: boolean;
  media: string;
  addEventListener: ReturnType<typeof vi.fn>;
  removeEventListener: ReturnType<typeof vi.fn>;
  addListener: ReturnType<typeof vi.fn>;
  removeListener: ReturnType<typeof vi.fn>;
  emit: (matches: boolean) => void;
  readonly listenerCount: number;
}

/** `MediaQueryList` double that counts attachments and can emit a change. */
function createMediaDouble(matches = false): MediaDouble {
  const listeners = new Set<() => void>();

  const double: MediaDouble = {
    matches,
    media: SYSTEM_THEME_QUERY,
    addEventListener: vi.fn((type: string, listener: () => void) => {
      if (type === 'change') listeners.add(listener);
    }),
    removeEventListener: vi.fn((type: string, listener: () => void) => {
      if (type === 'change') listeners.delete(listener);
    }),
    addListener: vi.fn((listener: () => void) => listeners.add(listener)),
    removeListener: vi.fn((listener: () => void) => listeners.delete(listener)),
    emit(next: boolean) {
      double.matches = next;
      listeners.forEach((listener) => listener());
    },
    get listenerCount() {
      return listeners.size;
    },
  };

  return double;
}

const asMediaQueryList = (double: MediaDouble): MediaQueryList =>
  double as unknown as MediaQueryList;

const resetRoot = (): void => {
  const root = document.documentElement;
  root.removeAttribute('data-theme');
  root.removeAttribute('data-theme-preference');
};

afterEach(() => {
  localStorage.clear();
  resetRoot();
  vi.restoreAllMocks();
});

describe('resolveTheme', () => {
  it('lets an explicit preference win over the operating system', () => {
    expect(resolveTheme('light', true)).toBe('light');
    expect(resolveTheme('dark', false)).toBe('dark');
  });

  it('resolves system from the media query', () => {
    expect(resolveTheme('system', true)).toBe('dark');
    expect(resolveTheme('system', false)).toBe('light');
  });
});

describe('resolveThemePreference', () => {
  it('keeps every supported preference', () => {
    expect(resolveThemePreference('light')).toBe('light');
    expect(resolveThemePreference('dark')).toBe('dark');
    expect(resolveThemePreference('system')).toBe('system');
  });

  it('falls back to system for unknown values', () => {
    expect(DEFAULT_THEME_PREFERENCE).toBe('system');
    expect(resolveThemePreference(null)).toBe('system');
    expect(resolveThemePreference(undefined)).toBe('system');
    expect(resolveThemePreference('')).toBe('system');
    expect(resolveThemePreference('sepia')).toBe('system');
  });
});

describe('preference persistence', () => {
  it('defaults to system when nothing is stored', () => {
    expect(readStoredPreference()).toBe('system');
  });

  it('keeps the legacy light and dark values working', () => {
    localStorage.setItem(THEME_STORAGE_KEY, 'light');
    expect(readStoredPreference()).toBe('light');

    localStorage.setItem(THEME_STORAGE_KEY, 'dark');
    expect(readStoredPreference()).toBe('dark');
  });

  it('reads a stored system preference', () => {
    localStorage.setItem(THEME_STORAGE_KEY, 'system');

    expect(readStoredPreference()).toBe('system');
  });

  it('falls back to system for an unknown stored value', () => {
    localStorage.setItem(THEME_STORAGE_KEY, 'sepia');

    expect(readStoredPreference()).toBe('system');
  });

  it('round-trips every preference under the shared key', () => {
    const values: ThemePreference[] = ['light', 'dark', 'system'];

    values.forEach((preference) => {
      savePreference(preference);

      expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe(preference);
      expect(readStoredPreference()).toBe(preference);
    });
  });

  it('survives a blocked storage implementation', () => {
    expect(readStoredPreference(blockedStorage)).toBe('system');
    expect(() => savePreference('dark', blockedStorage)).not.toThrow();
  });
});

describe('applied attributes', () => {
  it('writes the resolved palette and the preference separately', () => {
    expect(applyThemePreference('system', true)).toBe('dark');
    expect(document.documentElement.dataset.theme).toBe('dark');
    expect(document.documentElement.dataset.themePreference).toBe('system');

    expect(applyThemePreference('light', true)).toBe('light');
    expect(document.documentElement.dataset.theme).toBe('light');
    expect(document.documentElement.dataset.themePreference).toBe('light');
  });

  it('reads the preference from the document and defaults to system', () => {
    expect(getThemePreference()).toBe('system');

    document.documentElement.dataset.themePreference = 'dark';

    expect(getThemePreference()).toBe('dark');
  });

  it('restores the stored preference through the runtime resolver', () => {
    localStorage.setItem(THEME_STORAGE_KEY, 'dark');

    expect(applyStoredTheme(document.documentElement, false)).toBe('dark');
    expect(document.documentElement.dataset.themePreference).toBe('dark');

    localStorage.setItem(THEME_STORAGE_KEY, 'system');

    expect(applyStoredTheme(document.documentElement, false)).toBe('light');
    expect(document.documentElement.dataset.themePreference).toBe('system');
  });

  it('keeps the historical dark palette when the operating system cannot be read', () => {
    expect(applyStoredTheme(document.documentElement)).toBe(DEFAULT_THEME);
  });
});

describe('pre-paint and runtime equivalence', () => {
  const storedValues = [null, 'light', 'dark', 'system', 'sepia', ''];
  const mediaValues = [true as boolean | null, false as boolean | null, null as boolean | null];

  it.each(
    storedValues.flatMap((stored) => mediaValues.map((prefersDark) => [stored, prefersDark] as const)),
  )('agrees for stored %s and prefers-dark %s', (stored, prefersDark) => {
    resetRoot();
    runBootScript(stored, prefersDark);

    const bootTheme = document.documentElement.dataset.theme;
    const bootPreference = document.documentElement.dataset.themePreference;

    resetRoot();
    applyThemePreference(
      readStoredPreference(storageWith(stored)),
      prefersDark ?? DEFAULT_THEME === 'dark',
    );

    expect(bootTheme).toBe(document.documentElement.dataset.theme);
    expect(bootPreference).toBe(document.documentElement.dataset.themePreference);
  });
});

describe('ThemePreferenceController', () => {
  it('follows the operating system live while system is selected', () => {
    const media = createMediaDouble(false);
    const onChange = vi.fn<(theme: Theme, preference: ThemePreference) => void>();
    const events: ThemeChangeDetail[] = [];

    window.addEventListener(THEME_EVENT, (event) => {
      events.push((event as CustomEvent<ThemeChangeDetail>).detail);
    });

    const controller = new ThemePreferenceController({
      storage: localStorage,
      mediaQuery: () => asMediaQueryList(media),
      onChange,
    });

    expect(controller.preference).toBe('system');
    expect(controller.apply()).toBe('light');
    expect(controller.listening).toBe(true);
    expect(media.listenerCount).toBe(1);

    media.emit(true);

    expect(document.documentElement.dataset.theme).toBe('dark');
    expect(controller.theme).toBe('dark');
    expect(onChange).toHaveBeenLastCalledWith('dark', 'system');
    expect(events).toHaveLength(1);

    media.emit(false);

    expect(document.documentElement.dataset.theme).toBe('light');
    expect(onChange).toHaveBeenLastCalledWith('light', 'system');

    controller.destroy();
  });

  it('detaches once when an explicit preference leaves system', () => {
    const media = createMediaDouble(true);
    const controller = new ThemePreferenceController({
      storage: localStorage,
      mediaQuery: () => asMediaQueryList(media),
    });

    controller.apply();

    expect(media.listenerCount).toBe(1);

    expect(controller.select('light')).toBe('light');
    expect(media.listenerCount).toBe(0);
    expect(controller.listening).toBe(false);
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe('light');

    controller.select('dark');

    expect(media.listenerCount).toBe(0);
    expect(document.documentElement.dataset.theme).toBe('dark');

    controller.destroy();
    controller.destroy();

    expect(media.listenerCount).toBe(0);
  });

  it('never attaches a second media listener when system is reselected', () => {
    const media = createMediaDouble(false);
    const controller = new ThemePreferenceController({
      storage: localStorage,
      mediaQuery: () => asMediaQueryList(media),
    });

    controller.apply();
    controller.select('system');
    controller.select('system');
    controller.select('light');
    controller.select('system');

    expect(media.listenerCount).toBe(1);
    expect(media.addEventListener).toHaveBeenCalledTimes(2);

    media.emit(true);

    expect(document.documentElement.dataset.theme).toBe('dark');

    controller.destroy();
  });

  it('applies and persists a selection without a media query implementation', () => {
    const controller = new ThemePreferenceController({
      storage: localStorage,
      mediaQuery: () => null,
    });

    expect(controller.apply()).toBe(DEFAULT_THEME);
    expect(controller.select('light')).toBe('light');
    expect(document.documentElement.dataset.theme).toBe('light');
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe('light');

    controller.destroy();
  });
});
