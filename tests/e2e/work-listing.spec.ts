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

test('work listing renders all five published projects with accessible cards', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  await page.goto('/work', { waitUntil: 'load' });

  const cards = page.locator('[data-work-card]');
  await expect(cards).toHaveCount(5);

  const indices = await cards.locator('.work-card__index').allTextContents();
  expect(indices).toEqual(['01', '02', '03', '04', '05']);

  const titles = await cards.locator('.work-card__title').allTextContents();
  expect(titles).toEqual(['TomaNote', 'AV Seguros Real', 'VERA', 'Joyería Londres', 'KAJJA']);

  for (const slug of ['tomanote', 'av-seguros-real', 'vera', 'joyeria-londres', 'kajja']) {
    await expect(page.locator(`[data-work-card] a[href="/work/${slug}"]`).first()).toBeVisible();
  }

  const ctas = page.locator('.work-card__cta');
  await expect(ctas).toHaveCount(5);
  for (const cta of await ctas.all()) {
    await expect(cta).toContainText('View case study');
  }

  // cover media alt text present
  const images = page.locator('[data-work-card] img');
  const alts = await images.evaluateAll((nodes) =>
    nodes.map((node) => (node as HTMLImageElement).alt),
  );
  alts.forEach((alt) => expect(alt.length).toBeGreaterThan(0));

  expect(errors).toEqual([]);
});

test('work listing filters by category and updates the live count', async ({ page }) => {
  await page.goto('/work', { waitUntil: 'load' });

  const count = page.locator('[data-work-count]');
  await expect(count).toContainText('05 case studies');

  // All projects visible initially
  await expect(page.locator('[data-work-card]:not([hidden])')).toHaveCount(5);

  // Click a category pill that narrows the list
  const platformPill = page.getByRole('button', { name: 'Platform' });
  await platformPill.click();
  await expect(platformPill).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('[data-work-card]:not([hidden])')).toHaveCount(1);
  await expect(count).toContainText('01 case studies');

  // Back to All
  await page.getByRole('button', { name: 'All' }).click();
  await expect(page.locator('[data-work-card]:not([hidden])')).toHaveCount(5);
  await expect(count).toContainText('05 case studies');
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

test('work listing keyboard navigation exposes focus-visible states', async ({ page }) => {
  await page.goto('/work', { waitUntil: 'load' });
  await page.keyboard.press('Tab');
  const focused = page.locator(':focus-visible');
  await expect(focused).toBeVisible();
});

test('homepage featured work renders collection entries with links', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  await page.goto('/', { waitUntil: 'load' });

  const featuredCards = page.locator('[data-work-card]');
  await expect(featuredCards).toHaveCount(5);

  for (const slug of ['tomanote', 'av-seguros-real', 'vera', 'joyeria-londres', 'kajja']) {
    await expect(page.locator(`[data-work-card] a[href="/work/${slug}"]`).first()).toBeVisible();
  }

  await expect(page.locator('a[href="/work"][data-cursor="view"]')).toBeVisible();

  expect(errors).toEqual([]);
});

test('no prohibited brand string is served on work or home', async ({ page }) => {
  for (const route of ['/work', '/']) {
    const response = await page.goto(route, { waitUntil: 'domcontentloaded' });
    const html = (await response?.text())?.toLowerCase() ?? '';
    expect(html).not.toContain('mixxy');
  }
});
