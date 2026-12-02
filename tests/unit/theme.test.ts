import { beforeEach, describe, expect, it } from 'vitest';

import {
  DEFAULT_THEME,
  getTheme,
  nextTheme,
  readStoredTheme,
  saveTheme,
  THEME_STORAGE_KEY,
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

describe('theme persistence', () => {
  beforeEach(() => {
    localStorage.clear();
    document.documentElement.dataset.theme = DEFAULT_THEME;
  });

  it('defaults to dark when nothing is stored', () => {
    expect(readStoredTheme()).toBe('dark');
  });

  it('restores a persisted light theme', () => {
    localStorage.setItem(THEME_STORAGE_KEY, 'light');

    expect(readStoredTheme()).toBe('light');
  });

  it('falls back to dark for unknown stored values', () => {
    localStorage.setItem(THEME_STORAGE_KEY, 'sepia');

    expect(readStoredTheme()).toBe('dark');
  });

  it('persists the chosen theme under the shared storage key', () => {
    saveTheme('light');

    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe('light');

    saveTheme('dark');

    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe('dark');
  });

  it('survives a blocked storage implementation', () => {
    expect(readStoredTheme(blockedStorage)).toBe('dark');
    expect(() => saveTheme('light', blockedStorage)).not.toThrow();
  });

  it('reads the theme applied to the document', () => {
    expect(getTheme()).toBe('dark');

    document.documentElement.dataset.theme = 'light';

    expect(getTheme()).toBe('light');
  });

  it('toggles between both themes', () => {
    expect(nextTheme('dark')).toBe('light');
    expect(nextTheme('light')).toBe('dark');
  });
});
