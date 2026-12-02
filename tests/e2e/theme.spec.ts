import { expect, test } from '@playwright/test';

test('theme toggle updates the document and survives a reload', async ({ page }) => {
  await page.goto('/');

  const html = page.locator('html');

  await expect(html).toHaveAttribute('data-theme', 'dark');

  // The switcher lives in the menu footer, so the overlay has to be open first.
  await page.locator('[data-menu-toggle]').click();
  await page.locator('[data-menu] [data-theme-toggle]').first().click();

  await expect(html).toHaveAttribute('data-theme', 'light');
  await expect
    .poll(() => page.evaluate(() => localStorage.getItem('cc-theme')))
    .toBe('light');

  await page.reload();

  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');

  await page.locator('[data-menu-toggle]').click();
  await page.locator('[data-menu] [data-theme-toggle]').first().click();

  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
});
