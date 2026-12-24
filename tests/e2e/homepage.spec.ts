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

test('milestone timeline centers first card at start and last card at end', async ({ page }) => {
  await page.goto('/', { waitUntil: 'load' });

  await expect(page.locator('.node.active .year')).toHaveText('2018');

  await page.evaluate(() => {
    const wrap = document.getElementById('timelineWrap');
    if (!wrap) return;
    const rect = wrap.getBoundingClientRect();
    const top = window.scrollY + rect.top;
    window.scrollTo(0, top + wrap.offsetHeight - window.innerHeight);
  });

  await expect(page.locator('.node.active .year')).toHaveText('2026');

  const headerBox = await page.locator('.timeline-head').boundingBox();
  const activeNodeBox = await page.locator('.node.active').boundingBox();
  expect(headerBox).not.toBeNull();
  expect(activeNodeBox).not.toBeNull();
  const headerBottom = headerBox!.y + headerBox!.height;
  const nodeTop = activeNodeBox!.y;
  expect(headerBottom).toBeLessThanOrEqual(nodeTop + 1);
});
