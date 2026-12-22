import { expect, type Page, test } from '@playwright/test';

const PRIMARY_ROUTES = [
  { path: '/', label: 'Home', id: 'home' },
  { path: '/work', label: 'Work', id: 'work' },
  { path: '/lab', label: 'LAB', id: 'lab' },
  { path: '/about', label: 'About', id: 'about' },
  { path: '/resume', label: 'CV', id: 'resume' },
  { path: '/blog', label: 'Blog', id: 'blog' },
  { path: '/contact', label: 'Contact', id: 'contact' },
];

const PRIMARY_PATHS = PRIMARY_ROUTES.map((route) => route.path);

function trackConsoleErrors(page: Page): string[] {
  const errors: string[] = [];

  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  page.on('pageerror', (error) => errors.push(error.message));

  return errors;
}

test('every route renders the same shared shell', async ({ page }) => {
  for (const route of [...PRIMARY_PATHS, '/this-route-does-not-exist']) {
    await page.goto(route, { waitUntil: 'load' });

    await expect(page.locator('header[data-site-header]'), route).toBeVisible();
    await expect(page.locator('[data-menu]'), route).toHaveCount(1);
    await expect(page.locator('footer[data-site-footer]'), route).toBeVisible();
    await expect(page.locator('main#main'), route).toHaveCount(1);
    await expect(page.locator('[data-layout-grid]').first(), route).toBeAttached();

    const skipLink = page.locator('a.skip-link');
    await expect(skipLink, route).toHaveAttribute('href', '#main');
  }
});

test('the shared shell exposes the canonical information architecture', async ({ page }) => {
  for (const route of PRIMARY_PATHS) {
    await page.goto(route, { waitUntil: 'load' });

    const menuLinks = page.locator('[data-menu] [data-nav-link]');
    await expect(menuLinks, route).toHaveCount(PRIMARY_ROUTES.length);
    await expect(menuLinks, route).toHaveText(PRIMARY_ROUTES.map((item) => item.label));

    const hrefs = await menuLinks.evaluateAll((links) =>
      links.map((link) => link.getAttribute('href')),
    );
    expect(hrefs, `${route} must link to real routes`).toEqual(PRIMARY_PATHS);

    const footerLinks = page.locator('[data-footer-nav] a');
    await expect(footerLinks, route).toHaveCount(PRIMARY_ROUTES.length);
  }
});

test('active navigation state matches the current route', async ({ page }) => {
  for (const route of PRIMARY_ROUTES) {
    await page.goto(route.path, { waitUntil: 'load' });

    const item = page.locator(`[data-menu] [data-nav-link="${route.id}"]`);
    await expect(item, route.path).toHaveAttribute('aria-current', 'page');

    const current = page.locator('[data-menu] [aria-current]');
    await expect(current, route.path).toHaveCount(1);
  }
});

test('nested routes keep their parent section active', async ({ page }) => {
  for (const [path, id] of [
    ['/work/tomanote', 'work'],
    ['/lab/kajja', 'lab'],
  ] as const) {
    await page.goto(path, { waitUntil: 'load' });

    await expect(page.locator(`[data-menu] [data-nav-link="${id}"]`), path).toHaveAttribute(
      'aria-current',
      'true',
    );
    await expect(page.locator('[data-menu] [aria-current="page"]'), path).toHaveCount(0);
  }
});

test('unknown routes leave no active navigation entry', async ({ page }) => {
  await page.goto('/this-route-does-not-exist', { waitUntil: 'load' });

  await expect(page.locator('[data-menu] [aria-current]')).toHaveCount(0);
});

test('the menu is fully keyboard operable and restores focus', async ({ page }) => {
  await page.goto('/', { waitUntil: 'load' });

  const toggle = page.locator('[data-menu-toggle]');
  const menu = page.locator('[data-menu]');

  await toggle.focus();
  await page.keyboard.press('Enter');

  await expect(toggle).toHaveAttribute('aria-expanded', 'true');
  await expect(menu).toHaveAttribute('aria-hidden', 'false');
  await expect(menu.getByRole('link', { name: 'Home' })).toBeFocused();

  expect(await page.locator('main').evaluate((element) => (element as HTMLElement).inert)).toBe(
    true,
  );

  await page.keyboard.press('Escape');

  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  await expect(menu).toHaveAttribute('aria-hidden', 'true');
  await expect(toggle).toBeFocused();

  expect(await page.locator('main').evaluate((element) => (element as HTMLElement).inert)).toBe(
    false,
  );
});

test('the skip link is the first focusable control and targets the main region', async ({
  page,
}) => {
  await page.goto('/work', { waitUntil: 'load' });

  const skipLink = page.locator('a.skip-link');

  await page.keyboard.press('Tab');

  await expect(skipLink).toBeFocused();
  await expect(skipLink).toBeVisible();
  await expect(skipLink).toHaveAttribute('href', '#main');
  await expect(page.locator('main#main')).toHaveCount(1);
});

test('desktop layout keeps the header minimalist with active state in the menu and footer', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/about', { waitUntil: 'load' });

  const header = page.locator('header[data-site-header]');
  await expect(header.locator('nav')).toHaveCount(0);
  await expect(header.locator('a')).toHaveCount(1);
  await expect(page.locator('[data-menu-toggle]')).toBeVisible();

  await expect(page.locator('[data-menu] [data-nav-link="about"]')).toHaveAttribute(
    'aria-current',
    'page',
  );
  await expect(page.locator('[data-footer-nav] a').nth(3)).toHaveAttribute('aria-current', 'page');
});

test.describe('mobile', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test('keeps the full-screen menu and a nav-free header', async ({ page }) => {
    await page.goto('/contact', { waitUntil: 'load' });

    await expect(page.locator('header[data-site-header] nav')).toHaveCount(0);
    await expect(page.locator('[data-menu-toggle]')).toBeVisible();
    await expect
      .poll(() =>
        page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1),
      )
      .toBe(false);

    await page.locator('[data-menu-toggle]').click();

    const menu = page.locator('[data-menu]');
    await expect(menu).toHaveAttribute('aria-hidden', 'false');

    for (const item of PRIMARY_ROUTES) {
      await expect(menu.getByRole('link', { name: item.label, exact: true })).toBeVisible();
    }
  });
});

test('no prohibited brand string is served on any route', async ({ page }) => {
  for (const route of PRIMARY_PATHS) {
    const response = await page.request.get(route);
    const html = (await response.text()).toLowerCase();

    expect(html, `${route} must not mention prohibited content`).not.toContain('mixxy');
  }
});

test('no route reports console errors', async ({ page }) => {
  const errors = trackConsoleErrors(page);

  for (const route of PRIMARY_PATHS) {
    await page.goto(route, { waitUntil: 'load' });
  }

  expect(errors).toEqual([]);
});
