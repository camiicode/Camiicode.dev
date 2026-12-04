import { expect, test, type Page } from '@playwright/test';

const THEME = 'cc-theme';
const html = (page: Page) => page.locator('html');
const radio = (page: Page, value: 'light' | 'dark' | 'system') =>
  page.locator(`[data-menu] [data-theme-option="${value}"]`);

/**
 * Seeds the stored preference before the document boots and records every
 * palette applied to `<html>`, so a flash of the wrong theme can be detected
 * rather than inferred from a screenshot.
 */
async function prepare(
  page: Page,
  options: { stored: string | null; colorScheme: 'light' | 'dark' },
): Promise<void> {
  await page.emulateMedia({ colorScheme: options.colorScheme });

  await page.addInitScript(
    ({ key, stored }) => {
      try {
        // Seed once: a reload must observe what the control persisted, not the
        // fixture again.
        if (!sessionStorage.getItem('cc-theme-seeded')) {
          sessionStorage.setItem('cc-theme-seeded', '1');

          if (stored === null) localStorage.removeItem(key);
          else localStorage.setItem(key, stored);
        }
      } catch {
        /* The init script also runs on about:blank, where storage is blocked. */
      }

      const seen: string[] = [];
      Object.defineProperty(window, '__ccThemeSeen', { value: seen, configurable: true });

      new MutationObserver((records) => {
        records.forEach((record) => {
          if (record.target !== document.documentElement) return;
          if (record.attributeName !== 'data-theme') return;

          const value = document.documentElement.dataset.theme;
          if (value) seen.push(value);
        });
      }).observe(document, { subtree: true, attributes: true, attributeFilter: ['data-theme'] });
    },
    { key: THEME, stored: options.stored },
  );
}

/** Every palette applied since the last reset must be the expected one. */
async function expectNoWrongPalette(page: Page, expected: 'light' | 'dark'): Promise<void> {
  const seen = await page.evaluate(
    () => (window as unknown as { __ccThemeSeen: string[] }).__ccThemeSeen,
  );

  expect(seen.filter((value) => value !== expected)).toEqual([]);
}

async function clearPaletteLog(page: Page): Promise<void> {
  await page.evaluate(() => {
    (window as unknown as { __ccThemeSeen: string[] }).__ccThemeSeen.length = 0;
  });
}

async function openMenu(page: Page): Promise<void> {
  await page.locator('[data-menu-toggle]').click();
  await expect(page.locator('[data-menu]')).toHaveAttribute('aria-hidden', 'false');

  // The overlay hands focus to its first row after the opening animation, so
  // the control can only take keyboard input once that handoff has happened.
  await expect(page.locator('[data-menu] .menu-link').first()).toBeFocused();
  await expect(page.locator('[data-menu] .theme-switch')).toBeVisible();
}

test('system follows the operating system before paint and reacts live', async ({ page }) => {
  await prepare(page, { stored: null, colorScheme: 'dark' });
  await page.goto('/');

  await expect(html(page)).toHaveAttribute('data-theme-preference', 'system');
  await expect(html(page)).toHaveAttribute('data-theme', 'dark');
  await expectNoWrongPalette(page, 'dark');

  // Boot never writes a default the visitor did not choose.
  expect(await page.evaluate((key) => localStorage.getItem(key), THEME)).toBeNull();

  await clearPaletteLog(page);
  await page.emulateMedia({ colorScheme: 'light' });

  await expect(html(page)).toHaveAttribute('data-theme', 'light');
  await expect(html(page)).toHaveAttribute('data-theme-preference', 'system');
  await expectNoWrongPalette(page, 'light');

  await page.emulateMedia({ colorScheme: 'dark' });

  await expect(html(page)).toHaveAttribute('data-theme', 'dark');
});

test('an explicit preference wins over the operating system across reloads and routes', async ({
  page,
}) => {
  await prepare(page, { stored: 'dark', colorScheme: 'light' });
  await page.goto('/');

  await expect(html(page)).toHaveAttribute('data-theme', 'dark');
  await expect(html(page)).toHaveAttribute('data-theme-preference', 'dark');
  await expectNoWrongPalette(page, 'dark');

  await page.emulateMedia({ colorScheme: 'dark' });
  await page.emulateMedia({ colorScheme: 'light' });

  await expect(html(page)).toHaveAttribute('data-theme', 'dark');

  await page.reload();

  await expect(html(page)).toHaveAttribute('data-theme', 'dark');
  await expect(html(page)).toHaveAttribute('data-theme-preference', 'dark');

  await openMenu(page);
  await page.locator('[data-menu] a[href="/about"]').click();

  await expect(page).toHaveURL(/\/about$/);
  await expect(html(page)).toHaveAttribute('data-theme', 'dark');
  await expect(html(page)).toHaveAttribute('data-theme-preference', 'dark');
  await expectNoWrongPalette(page, 'dark');
});

test('a stored legacy light value keeps its palette against a dark system', async ({ page }) => {
  await prepare(page, { stored: 'light', colorScheme: 'dark' });
  await page.goto('/');

  await expect(html(page)).toHaveAttribute('data-theme', 'light');
  await expect(html(page)).toHaveAttribute('data-theme-preference', 'light');
  await expectNoWrongPalette(page, 'light');
});

test('an unknown stored value falls back to system', async ({ page }) => {
  await prepare(page, { stored: 'sepia', colorScheme: 'light' });
  await page.goto('/');

  await expect(html(page)).toHaveAttribute('data-theme-preference', 'system');
  await expect(html(page)).toHaveAttribute('data-theme', 'light');
  await expectNoWrongPalette(page, 'light');
});

test('the three-way control is keyboard operable and exposes its state', async ({ page }) => {
  await prepare(page, { stored: 'system', colorScheme: 'light' });
  await page.goto('/');
  await openMenu(page);

  await expect(page.locator('[data-menu] .theme-switch')).toHaveAttribute(
    'aria-label',
    'Theme',
  );
  await expect(page.getByRole('radio', { name: 'System theme' })).toBeChecked();

  await page.getByRole('radio', { name: 'System theme' }).focus();
  await page.keyboard.press('ArrowLeft');

  await expect(page.getByRole('radio', { name: 'Dark theme' })).toBeChecked();
  await expect(page.getByRole('radio', { name: 'Dark theme' })).toBeFocused();
  await expect(html(page)).toHaveAttribute('data-theme', 'dark');
  await expect(html(page)).toHaveAttribute('data-theme-preference', 'dark');

  await page.keyboard.press('ArrowLeft');

  await expect(page.getByRole('radio', { name: 'Light theme' })).toBeChecked();
  await expect(html(page)).toHaveAttribute('data-theme', 'light');
  await expect(html(page)).toHaveAttribute('data-theme-preference', 'light');
  await expect
    .poll(() => page.evaluate((key) => localStorage.getItem(key), THEME))
    .toBe('light');

  await page.reload();

  await expect(html(page)).toHaveAttribute('data-theme', 'light');
  await expect(html(page)).toHaveAttribute('data-theme-preference', 'light');
});

test('no media listener accumulates across changes and navigation', async ({ page }) => {
  await prepare(page, { stored: 'system', colorScheme: 'light' });
  await page.goto('/');
  await openMenu(page);

  await radio(page, 'light').check();
  await radio(page, 'system').check();
  await radio(page, 'dark').check();
  await radio(page, 'system').check();

  await page.locator('[data-menu] a[href="/work"]').click();
  await expect(page).toHaveURL(/\/work$/);

  const audit = () =>
    page.evaluate(() =>
      (
        window as unknown as {
          __ccTheme: {
            snapshot: () => { preference: string; theme: string; listening: boolean };
          };
        }
      ).__ccTheme.snapshot(),
    );

  expect(await audit()).toMatchObject({ preference: 'system', listening: true });

  await page.emulateMedia({ colorScheme: 'dark' });

  await expect(html(page)).toHaveAttribute('data-theme', 'dark');
  expect(await audit()).toMatchObject({ preference: 'system', theme: 'dark', listening: true });
});
