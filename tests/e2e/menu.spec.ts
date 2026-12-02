import { expect, test } from '@playwright/test';

test('full-screen menu opens, navigates and closes', async ({ page }) => {
  await page.goto('/');

  const toggle = page.locator('[data-menu-toggle]');
  const menu = page.locator('[data-menu]');

  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  await expect(menu).toHaveAttribute('aria-hidden', 'true');

  await toggle.click();

  await expect(toggle).toHaveAttribute('aria-expanded', 'true');
  await expect(menu).toHaveAttribute('aria-hidden', 'false');
  await expect(menu.getByRole('link', { name: 'Home', exact: true })).toBeVisible();
  await expect(menu.getByRole('link', { name: 'About', exact: true })).toBeVisible();

  await menu.getByRole('link', { name: 'Featured', exact: true }).click();

  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  await expect(menu).toHaveAttribute('aria-hidden', 'true');

  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(300);
});

test('menu closes with the Escape key', async ({ page }) => {
  await page.goto('/');

  const toggle = page.locator('[data-menu-toggle]');

  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-expanded', 'true');

  await page.keyboard.press('Escape');

  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  await expect(page.locator('[data-menu]')).toHaveAttribute('aria-hidden', 'true');
});
