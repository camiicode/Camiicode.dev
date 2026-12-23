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

test('work listing renders reel frames and numbered list for all five projects', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  await page.goto('/work', { waitUntil: 'load' });

  const frames = page.locator('[data-reel-frame]');
  await expect(frames).toHaveCount(5);

  const items = page.locator('[data-work-item]');
  await expect(items).toHaveCount(5);

  const indices = await items.locator('.work-list__index').allTextContents();
  expect(indices).toEqual(['01', '02', '03', '04', '05']);

  const titles = await items.locator('.work-list__title').allTextContents();
  expect(titles).toEqual(['TomaNote', 'AV Seguros Real', 'VERA', 'Joyería Londres', 'KAJJA']);

  for (const slug of ['tomanote', 'av-seguros-real', 'vera', 'joyeria-londres', 'kajja']) {
    await expect(page.locator(`[data-work-item] a[href="/work/${slug}"]`).first()).toBeVisible();
  }

  const ctas = page.locator('.work-list__cta');
  await expect(ctas).toHaveCount(5);
  for (const cta of await ctas.all()) {
    await expect(cta).toContainText('View case study');
  }

  // cover media alt text present in reel
  const images = page.locator('[data-reel-frame] img');
  const alts = await images.evaluateAll((nodes) =>
    nodes.map((node) => (node as HTMLImageElement).alt),
  );
  alts.forEach((alt) => expect(alt.length).toBeGreaterThan(0));

  expect(errors).toEqual([]);
});

test('work reel shows 01 / 05 and supports prev/next navigation', async ({ page }) => {
  await page.goto('/work', { waitUntil: 'load' });

  const indexEl = page.locator('[data-reel-index]');
  await expect(indexEl).toContainText('01 / 05');

  const activeCase = page.locator('[data-active-case]');
  await expect(activeCase).toContainText('Case Study 01 / 05');

  await page.locator('[data-reel-next]').click();
  await expect(indexEl).toContainText('02 / 05');
  await expect(activeCase).toContainText('Case Study 02 / 05');

  await page.locator('[data-reel-prev]').click();
  await expect(indexEl).toContainText('01 / 05');
});

test('work listing filters by category and updates the live count', async ({ page }) => {
  await page.goto('/work', { waitUntil: 'load' });

  const count = page.locator('[data-work-count]');
  await expect(count).toContainText('05 case studies');

  await expect(page.locator('[data-work-item]:not([hidden])')).toHaveCount(5);

  const platformPill = page.getByRole('button', { name: 'Platform' });
  await platformPill.click();
  await expect(platformPill).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('[data-work-item]:not([hidden])')).toHaveCount(1);
  await expect(count).toContainText('01 case studies');

  await page.getByRole('button', { name: 'All' }).click();
  await expect(page.locator('[data-work-item]:not([hidden])')).toHaveCount(5);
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

test('work reel keyboard controls advance the index', async ({ page }) => {
  await page.goto('/work', { waitUntil: 'load' });
  const reel = page.locator('[data-work-reel]');
  await reel.focus();
  // focus the reel container is not focusable by default; use next button
  await page.locator('[data-reel-next]').focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('[data-reel-index]')).toContainText('02 / 05');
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
