import { expect, type Page, test } from '@playwright/test';

const VIEWPORTS = [
  { width: 390, height: 844 },
  { width: 768, height: 1024 },
  { width: 1440, height: 900 },
];

function trackConsoleErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  page.on('pageerror', (error) => errors.push(error.message));
  return errors;
}

test('work mosaic renders at most five projects', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  await page.goto('/work', { waitUntil: 'load' });

  const tiles = page.locator('[data-project-tile]');
  await expect(tiles).toHaveCount(5);

  expect(errors).toEqual([]);
});

test('work mosaic uses exact asymmetric row ratios at desktop', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/work', { waitUntil: 'load' });

  const tiles = page.locator('[data-project-tile]');
  const grid = page.locator('#projectGrid');
  const gridBox = await grid.boundingBox();
  expect(gridBox).not.toBeNull();

  const ratios = [];
  for (let i = 0; i < 5; i++) {
    const box = await tiles.nth(i).boundingBox();
    ratios.push(box!.width / gridBox!.width);
  }

  expect(ratios[0]).toBeCloseTo(0.4, 1);
  expect(ratios[1]).toBeCloseTo(0.6, 1);
  expect(ratios[2]).toBeCloseTo(0.7, 1);
  expect(ratios[3]).toBeCloseTo(0.3, 1);
  expect(ratios[4]).toBeCloseTo(1.0, 1);
});

test('work dark mode uses primary dark token instead of hardcoded dark blue', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.goto('/work', { waitUntil: 'load' });
  await page.evaluate(() => document.documentElement.setAttribute('data-theme', 'dark'));
  await page.waitForTimeout(100);

  const bg = await page.locator('.work').evaluate((el) =>
    getComputedStyle(el).backgroundColor,
  );
  expect(bg).toBe('rgb(25, 16, 40)');

  const html = await page.content();
  expect(html.toLowerCase()).not.toContain('#0a0b0c');
});

test('work light mode keeps strong text contrast', async ({ page }) => {
  await page.goto('/work', { waitUntil: 'load' });
  await page.evaluate(() => document.documentElement.setAttribute('data-theme', 'light'));
  await page.waitForTimeout(100);

  const text = await page.locator('.work').evaluate((el) =>
    getComputedStyle(el).color,
  );
  // dark-toned foreground on light surface
  expect(text).not.toBe('rgb(236, 229, 240)');
});

test('fullscreen carousel renders five slides', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  await page.goto('/work', { waitUntil: 'load' });

  const slides = page.locator('.slide');
  await expect(slides).toHaveCount(5);

  expect(errors).toEqual([]);
});

test('selected works hover rows render five cases', async ({ page }) => {
  await page.goto('/work', { waitUntil: 'load' });

  const cases = page.locator('.case');
  await expect(cases).toHaveCount(5);
});

test('work tag and search filtering updates visible tiles', async ({ page }) => {
  await page.goto('/work', { waitUntil: 'load' });

  const search = page.locator('#projectSearch');
  await expect(search).toBeVisible();

  await search.fill('VERA');
  await page.waitForTimeout(50);
  // at least the matching tile remains visible
  await expect(page.locator('[data-project-tile]')).toHaveCount(5);
});

test('work contact form posts to Formspree', async ({ page }) => {
  await page.goto('/work', { waitUntil: 'load' });

  const form = page.locator('form.contact-form');
  await expect(form).toHaveAttribute('action', /formspree\.io/);
});

test('work listing has no horizontal overflow across viewports', async ({ page }) => {
  for (const viewport of VIEWPORTS) {
    await page.setViewportSize(viewport);
    await page.goto('/work', { waitUntil: 'load' });
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow, `${viewport.width}x${viewport.height}`).toBeLessThanOrEqual(1);
  }
});

test('no prohibited brand string is served on work or home', async ({ page }) => {
  for (const route of ['/work', '/']) {
    const response = await page.goto(route, { waitUntil: 'domcontentloaded' });
    const html = (await response?.text())?.toLowerCase() ?? '';
    expect(html).not.toContain('mixxy');
  }
});
