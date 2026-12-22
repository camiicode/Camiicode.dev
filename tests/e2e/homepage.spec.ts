import { expect, test } from '@playwright/test';

test('homepage renders cleanly with the hero portrait and 3D scene', async ({ page }) => {
  const errors: string[] = [];

  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  page.on('pageerror', (error) => errors.push(error.message));

  const response = await page.goto('/', { waitUntil: 'load' });
  expect(response?.status()).toBe(200);

  await expect(page).toHaveTitle(/Camiicode/);
  await expect(page.getByRole('heading', { level: 1 })).toContainText('AI ENGINEER & FULLSTACK');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('DEVELOPER');
  await expect(page.locator('[data-hero]')).toBeVisible();
  await expect(page.locator('[data-hero] canvas')).toBeVisible();

  const portrait = page.locator('[data-hero-portrait] img');
  await expect(portrait).toHaveAttribute('src', '/images/main-hero.png');

  await expect
    .poll(() =>
      portrait.evaluate((image: HTMLImageElement) => image.complete && image.naturalWidth > 0),
    )
    .toBe(true);

  const hasHorizontalOverflow = await page.evaluate(
    () => document.documentElement.scrollWidth > window.innerWidth + 1,
  );
  expect(hasHorizontalOverflow).toBe(false);

  expect(errors).toEqual([]);
});
