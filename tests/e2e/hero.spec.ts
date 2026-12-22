import { expect, test } from '@playwright/test';

const VIEWPORTS = [
  { width: 390, height: 844 },
  { width: 1440, height: 900 },
];

test.describe('hero positioning headline', () => {
  for (const viewport of VIEWPORTS) {
    test(`displays the updated headline at ${viewport.width}x${viewport.height}`, async ({ page }) => {
      await page.setViewportSize(viewport);
      await page.goto('/', { waitUntil: 'load' });

      await expect(page.getByRole('heading', { level: 1 })).toContainText('AI ENGINEER & FULLSTACK');
      await expect(page.getByRole('heading', { level: 1 })).toContainText('DEVELOPER');

      const hasHorizontalOverflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth + 1,
      );
      expect(hasHorizontalOverflow).toBe(false);
    });
  }

  test('renders no retired headline and no prohibited brand string', async ({ page }) => {
    await page.goto('/', { waitUntil: 'load' });

    const html = (await page.content()).toLowerCase();
    expect(html).not.toContain('creative web');
    expect(html).not.toContain('mixxy');
  });
});