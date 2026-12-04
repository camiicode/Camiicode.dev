import { expect, type Page, test } from '@playwright/test';

/**
 * A client-side navigation keeps the same `window`; a full document load does
 * not. Stamping a value on `window` before navigating therefore proves whether
 * the router swapped the page or the browser reloaded it.
 */
async function stampDocument(page: Page): Promise<string> {
  const id = `doc-${Date.now()}-${Math.random().toString(36).slice(2)}`;

  await page.evaluate((value) => {
    (window as unknown as { __ccDocument: string }).__ccDocument = value;
  }, id);

  return id;
}

async function documentStamp(page: Page): Promise<string | null> {
  return page.evaluate(
    () => (window as unknown as { __ccDocument?: string }).__ccDocument ?? null,
  );
}

test('navigates primary and nested routes without reloading the document', async ({ page }) => {
  await page.goto('/', { waitUntil: 'load' });
  const stamp = await stampDocument(page);

  await page.locator('[data-primary-nav] a[href="/work"]').click();

  await expect(page).toHaveURL(/\/work$/);
  await expect(page.locator('h1')).toContainText('Products in production');
  expect(await documentStamp(page)).toBe(stamp);

  await page.locator('a[href="/work/tomanote"]').first().click();

  await expect(page).toHaveURL(/\/work\/tomanote$/);
  await expect(page.locator('h1')).toContainText('Tomanote');
  expect(await documentStamp(page)).toBe(stamp);
});

test('updates the active navigation state after a client-side navigation', async ({ page }) => {
  await page.goto('/', { waitUntil: 'load' });
  const stamp = await stampDocument(page);

  await page.locator('[data-primary-nav] a[href="/lab"]').click();

  await expect(page).toHaveURL(/\/lab$/);
  expect(await documentStamp(page)).toBe(stamp);

  await expect(page.locator('[data-menu] [data-nav-link="lab"]')).toHaveAttribute(
    'aria-current',
    'page',
  );
  await expect(page.locator('[data-primary-nav] [data-nav-link="lab"]')).toHaveAttribute(
    'aria-current',
    'page',
  );
  await expect(page.locator('[data-menu] [aria-current="page"]')).toHaveCount(1);
});

test('history navigation keeps the theme and the language', async ({ page }) => {
  await page.goto('/', { waitUntil: 'load' });
  const stamp = await stampDocument(page);

  await page.locator('#top [data-cv-lang="es"]').click();
  await expect
    .poll(() => page.evaluate(() => localStorage.getItem('cc-lang')))
    .toBe('es');

  await page.locator('[data-menu-toggle]').click();
  await page.locator('[data-menu] [data-theme-toggle]').first().click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await page.keyboard.press('Escape');

  await page.locator('[data-primary-nav] a[href="/about"]').click();
  await expect(page).toHaveURL(/\/about$/);
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await expect(page.locator('html')).toHaveAttribute('lang', 'es');

  await page.goBack();

  await expect(page).toHaveURL(/\/$/);
  expect(await documentStamp(page)).toBe(stamp);
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');

  const cvHref = await page
    .locator('#top [data-cv-download] [data-cv-link]')
    .getAttribute('href');
  expect(cvHref).toContain('Hoja');

  await page.goForward();

  await expect(page).toHaveURL(/\/about$/);
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
});

test('restores the scroll position when navigating back', async ({ page }) => {
  await page.goto('/work', { waitUntil: 'load' });

  await page.evaluate(() => window.scrollTo(0, 700));
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(400);

  await page.locator('[data-primary-nav] a[href="/about"]').click();
  await expect(page).toHaveURL(/\/about$/);
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeLessThan(50);

  await page.goBack();

  await expect(page).toHaveURL(/\/work$/);
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(200);
});

test('closes the menu and clears inert state when navigating from it', async ({ page }) => {
  await page.goto('/', { waitUntil: 'load' });

  await page.locator('[data-menu-toggle]').click();
  await expect(page.locator('[data-menu]')).toHaveAttribute('aria-hidden', 'false');
  expect(await page.locator('main').evaluate((element) => (element as HTMLElement).inert)).toBe(
    true,
  );

  await page.locator('[data-menu] [data-nav-link="work"]').click();

  await expect(page).toHaveURL(/\/work$/);
  await expect(page.locator('[data-menu]')).toHaveAttribute('aria-hidden', 'true');
  await expect(page.locator('[data-menu-toggle]')).toHaveAttribute('aria-expanded', 'false');
  expect(await page.locator('main').evaluate((element) => (element as HTMLElement).inert)).toBe(
    false,
  );
  expect(
    await page.evaluate(() => document.documentElement.classList.contains('menu-open')),
  ).toBe(false);
});

test('shares a view transition name between a card and its detail heading', async ({ page }) => {
  await page.goto('/work', { waitUntil: 'load' });

  const card = page.locator('a[href="/work/tomanote"]').first();
  const cardName = await card.evaluate(
    (element) => getComputedStyle(element).viewTransitionName,
  );

  expect(cardName).toBe('work-tomanote');

  await card.click();
  await expect(page).toHaveURL(/\/work\/tomanote$/);

  const headingName = await page
    .locator('h1')
    .evaluate((element) => getComputedStyle(element).viewTransitionName);

  expect(headingName).toBe('work-tomanote');
});

test.describe('reduced motion', () => {
  test.use({ reducedMotion: 'reduce' });

  test('still swaps content client-side', async ({ page }) => {
    await page.goto('/', { waitUntil: 'load' });
    const stamp = await stampDocument(page);

    await page.locator('[data-primary-nav] a[href="/contact"]').click();

    await expect(page).toHaveURL(/\/contact$/);
    await expect(page.locator('h1')).toContainText('Shall we build something?');
    expect(await documentStamp(page)).toBe(stamp);
  });
});

test('repeated navigation leaves no duplicate document state or console errors', async ({
  page,
}) => {
  const errors: string[] = [];

  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  page.on('pageerror', (error) => errors.push(error.message));

  await page.goto('/', { waitUntil: 'load' });
  const stamp = await stampDocument(page);

  const route = [
    ['/work', /\/work$/],
    ['/lab', /\/lab$/],
    ['/about', /\/about$/],
    ['/resume', /\/resume$/],
    ['/blog', /\/blog$/],
    ['/contact', /\/contact$/],
    ['/', /\/$/],
  ] as const;

  for (const [href, url] of route) {
    await page.locator(`[data-primary-nav] a[href="${href}"]`).click();
    await expect(page).toHaveURL(url);
  }

  expect(await documentStamp(page)).toBe(stamp);
  await expect(page.locator('[data-menu]')).toHaveCount(1);
  await expect(page.locator('.cursor')).toHaveCount(1);
  await expect(page.locator('main#main')).toHaveCount(1);
  await expect(page.locator('a.skip-link')).toHaveCount(1);

  await page.locator('[data-menu-toggle]').click();
  await page.locator('[data-menu] [data-theme-toggle]').first().click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');

  await page.locator('[data-menu] [data-theme-toggle]').first().click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');

  await page.keyboard.press('Escape');

  expect(errors).toEqual([]);
});
