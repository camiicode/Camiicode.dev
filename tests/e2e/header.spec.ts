import { expect, test } from '@playwright/test';

const VIEWPORTS = [
  { width: 390, height: 844 },
  { width: 768, height: 1024 },
  { width: 1440, height: 900 },
];

const PRIMARY_PATHS = ['/', '/work', '/lab', '/about', '/resume', '/blog', '/contact'];

test.describe('header exclusivity', () => {
  for (const viewport of VIEWPORTS) {
    test(`renders only the brand and the menu toggle at ${viewport.width}x${viewport.height}`, async ({
      page,
    }) => {
      await page.setViewportSize(viewport);
      await page.goto('/', { waitUntil: 'load' });

      const header = page.locator('header[data-site-header]');
      await expect(header.locator('a')).toHaveCount(1);
      await expect(header.locator('nav')).toHaveCount(0);
      await expect(header.locator('[data-menu-toggle]')).toHaveCount(1);
    });
  }

  test('menu and footer expose all seven routes with accurate active state', async ({ page }) => {
    await page.goto('/about', { waitUntil: 'load' });

    const menuLinks = page.locator('[data-menu] [data-nav-link]');
    await expect(menuLinks).toHaveCount(7);

    const footerLinks = page.locator('[data-footer-nav] a');
    await expect(footerLinks).toHaveCount(7);

    await expect(page.locator('[data-menu] [data-nav-link="about"]')).toHaveAttribute(
      'aria-current',
      'page',
    );
    await expect(page.locator('[data-footer-nav] a').nth(3)).toHaveAttribute('aria-current', 'page');
  });

  test('overlay shows each navigation label exactly once', async ({ page }) => {
    await page.goto('/', { waitUntil: 'load' });
    await page.locator('[data-menu-toggle]').click();

    const menu = page.locator('[data-menu]');
    await expect(menu).toHaveAttribute('aria-hidden', 'false');

    for (const label of ['Home', 'Work', 'LAB', 'About', 'CV', 'Blog', 'Contact']) {
      await expect(menu.getByRole('link', { name: label, exact: true })).toHaveCount(1);
    }
  });

  test('escape restores focus to the toggle', async ({ page }) => {
    await page.goto('/', { waitUntil: 'load' });

    const toggle = page.locator('[data-menu-toggle]');
    await toggle.focus();
    await page.keyboard.press('Enter');
    await expect(toggle).toHaveAttribute('aria-expanded', 'true');

    await page.keyboard.press('Escape');
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await expect(toggle).toBeFocused();
  });

  test('background becomes inert while the menu is open', async ({ page }) => {
    await page.goto('/', { waitUntil: 'load' });

    await page.locator('[data-menu-toggle]').click();
    expect(await page.locator('main').evaluate((el) => (el as HTMLElement).inert)).toBe(true);
    expect(await page.locator('.site-footer').evaluate((el) => (el as HTMLElement).inert)).toBe(true);

    await page.keyboard.press('Escape');
    expect(await page.locator('main').evaluate((el) => (el as HTMLElement).inert)).toBe(false);
  });

  test('no prohibited brand string on any route', async ({ page }) => {
    for (const path of PRIMARY_PATHS) {
      const response = await page.request.get(path);
      const html = (await response.text()).toLowerCase();
      expect(html, path).not.toContain('mixxy');
    }
  });
});