import { expect, type Page, test } from '@playwright/test';

const STATIC_ROUTES = ['/', '/work', '/lab', '/about', '/resume', '/blog', '/contact'];

const DETAIL_ROUTES = [
  '/work/tomanote',
  '/work/av-seguros',
  '/work/vera',
  '/work/joyeria-londres',
  '/work/spring-step',
  '/lab/kajja',
  '/lab/microcosm',
  '/lab/ormma',
];

function trackConsoleErrors(page: Page): string[] {
  const errors: string[] = [];

  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  page.on('pageerror', (error) => errors.push(error.message));

  return errors;
}

test('every static route responds 200 with one h1, metadata and no console errors', async ({
  page,
}) => {
  const errors = trackConsoleErrors(page);

  for (const route of STATIC_ROUTES) {
    const response = await page.goto(route, { waitUntil: 'load' });

    expect(response?.status(), `${route} should return 200`).toBe(200);
    await expect(page, `${route} should keep the site title`).toHaveTitle(/Camiicode/);
    await expect(page.locator('h1'), `${route} should expose exactly one h1`).toHaveCount(1);
    await expect(page.locator('main#main')).toBeVisible();
  }

  expect(errors).toEqual([]);
});

test('dynamic detail routes resolve for published slugs', async ({ page }) => {
  const errors = trackConsoleErrors(page);

  for (const route of DETAIL_ROUTES) {
    const response = await page.goto(route, { waitUntil: 'load' });

    expect(response?.status(), `${route} should return 200`).toBe(200);
    await expect(page.locator('h1'), `${route} should render a heading`).toBeVisible();
  }

  expect(errors).toEqual([]);
});

test('unknown routes and unknown slugs render the custom 404 page', async ({ page }) => {
  for (const route of ['/this-route-does-not-exist', '/work/unknown-project', '/blog/no-post']) {
    const response = await page.goto(route, { waitUntil: 'load' });

    const notFound = page.locator('[data-not-found]');

    expect(response?.status(), `${route} should return 404`).toBe(404);
    await expect(notFound).toBeVisible();
    await expect(notFound.getByRole('link', { name: 'Volver al inicio' })).toHaveAttribute(
      'href',
      '/',
    );
  }
});

test('no prohibited brand string is publicly served', async ({ page }) => {
  for (const route of STATIC_ROUTES) {
    const response = await page.goto(route, { waitUntil: 'domcontentloaded' });
    const html = (await response?.text())?.toLowerCase() ?? '';

    expect(html, `${route} must not mention prohibited content`).not.toContain('mixxy');
  }
});
