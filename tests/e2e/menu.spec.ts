import { expect, test } from '@playwright/test';

test('full-screen menu opens, navigates to a route and closes', async ({ page }) => {
  await page.goto('/');

  const toggle = page.locator('[data-menu-toggle]');
  const menu = page.locator('[data-menu]');

  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  await expect(menu).toHaveAttribute('aria-hidden', 'true');

  await toggle.click();

  await expect(toggle).toHaveAttribute('aria-expanded', 'true');
  await expect(menu).toHaveAttribute('aria-hidden', 'false');
  await expect(menu.getByRole('link', { name: 'Home', exact: true })).toBeVisible();
  await expect(menu.getByRole('link', { name: 'Work', exact: true })).toBeVisible();

  await menu.getByRole('link', { name: 'Work', exact: true }).click();

  await page.waitForURL('**/work');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Selected Work.');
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

test('Featured Work CTA navigates to the work page', async ({ page }) => {
  await page.goto('/');

  await page.locator('[data-hero]').getByRole('link', { name: 'Featured Work' }).click();

  await page.waitForURL('**/work');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Selected');
});
