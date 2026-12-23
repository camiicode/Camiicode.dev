import { expect, type Page, test } from '@playwright/test';

const SLUGS = ['tomanote', 'av-seguros-real', 'vera', 'joyeria-londres', 'kajja'];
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

test('all case study routes load with one h1 and unique metadata', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  const titles = new Set<string>();
  const descriptions = new Set<string>();

  for (const slug of SLUGS) {
    const response = await page.goto(`/work/${slug}`, { waitUntil: 'load' });

    expect(response?.status(), `${slug} should return 200`).toBe(200);
    await expect(page.locator('h1'), `${slug} should expose exactly one h1`).toHaveCount(1);
    await expect(page.locator('main#main')).toBeVisible();

    const title = await page.title();
    const description =
      (await page.locator('meta[name="description"]').getAttribute('content')) ?? '';

    expect(title, `${slug} title`).toContain('Camiicode');
    expect(description.length, `${slug} description`).toBeGreaterThan(20);

    titles.add(title);
    descriptions.add(description);
  }

  expect(titles.size).toBe(SLUGS.length);
  expect(descriptions.size).toBe(SLUGS.length);
  expect(errors).toEqual([]);
});

test('hero counter shows Case Study 0X / 05', async ({ page }) => {
  for (let index = 0; index < SLUGS.length; index++) {
    await page.goto(`/work/${SLUGS[index]}`, { waitUntil: 'load' });
    await expect(page.locator('[data-case-counter]')).toContainText(
      `Case Study ${String(index + 1).padStart(2, '0')} / 05`,
    );
  }
});

test('spec rail exposes Role, Responsibilities and Technologies', async ({ page }) => {
  await page.goto('/work/tomanote', { waitUntil: 'load' });

  const spec = page.locator('[data-case-spec]');
  await expect(spec).toContainText('Role');
  await expect(spec).toContainText('Responsibilities');
  await expect(spec).toContainText('Technologies');
});

test('KAJJA live link has the correct href and rel attributes', async ({ page }) => {
  await page.goto('/work/kajja', { waitUntil: 'load' });

  const link = page.locator('[data-case-live]');
  await expect(link).toHaveAttribute('href', 'https://kajja.online');
  await expect(link).toHaveAttribute('rel', 'noopener noreferrer');
  await expect(link).toHaveAttribute('target', '_blank');
});

test('overview and numbered challenge items render', async ({ page }) => {
  await page.goto('/work/tomanote', { waitUntil: 'load' });

  await expect(page.locator('[data-case-overview]')).toBeVisible();

  const challenges = page.locator('[data-case-challenge-item]');
  await expect(challenges).toHaveCount(2);
  await expect(challenges.nth(0)).toContainText('01');
  await expect(challenges.nth(1)).toContainText('02');
});

test('approach renders three numbered phases', async ({ page }) => {
  await page.goto('/work/tomanote', { waitUntil: 'load' });

  const steps = page.locator('[data-case-step]');
  await expect(steps).toHaveCount(3);
  await expect(steps.nth(0)).toContainText('01');
  await expect(steps.nth(0)).toContainText('Discover');
  await expect(steps.nth(1)).toContainText('02');
  await expect(steps.nth(1)).toContainText('Define');
  await expect(steps.nth(2)).toContainText('03');
  await expect(steps.nth(2)).toContainText('Deliver');
});

test('gallery renders five numbered tiles with a twelve-column grid on desktop', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/work/tomanote', { waitUntil: 'load' });

  const tiles = page.locator('[data-case-tile]');
  await expect(tiles).toHaveCount(5);

  for (let index = 0; index < 5; index++) {
    await expect(tiles.nth(index)).toContainText(String(index + 1).padStart(2, '0'));
  }

  const columns = await page
    .locator('[data-case-gallery]')
    .evaluate((element) => getComputedStyle(element).gridTemplateColumns.split(' ').length);
  expect(columns).toBe(12);
});

test('gallery collapses to a single column on mobile', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/work/tomanote', { waitUntil: 'load' });

  const columns = await page
    .locator('[data-case-gallery]')
    .evaluate((element) => getComputedStyle(element).gridTemplateColumns.split(' ').length);
  expect(columns).toBe(1);
});

test('impact grid renders four numbered verified outcomes', async ({ page }) => {
  await page.goto('/work/tomanote', { waitUntil: 'load' });

  const items = page.locator('[data-case-impact-item]');
  await expect(items).toHaveCount(4);

  for (let index = 0; index < 4; index++) {
    await expect(items.nth(index)).toContainText(String(index + 1).padStart(2, '0'));
  }
});

test('related section renders three cards and a back link to /work', async ({ page }) => {
  await page.goto('/work/tomanote', { waitUntil: 'load' });

  const cards = page.locator('[data-case-related-card]');
  await expect(cards).toHaveCount(3);

  const backLink = page.locator('[data-case-back]');
  await expect(backLink).toHaveAttribute('href', '/work');
});

test('marquee CTA stops animating under reduced motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/work/tomanote', { waitUntil: 'load' });

  const track = page.locator('[data-case-marquee-track]');
  const animationName = await track.evaluate((element) => getComputedStyle(element).animationName);
  expect(animationName).toBe('none');
});

test('case study pages are keyboard operable', async ({ page }) => {
  await page.goto('/work/tomanote', { waitUntil: 'load' });

  await page.keyboard.press('Tab');

  const focusedTag = await page.evaluate(() => document.activeElement?.tagName ?? '');
  expect(['A', 'BUTTON']).toContain(focusedTag);

  const relatedCards = page.locator('[data-case-related-card]');
  const href = await relatedCards.first().getAttribute('href');
  expect(href).toBeTruthy();
});

test('case study pages have no horizontal overflow across viewports and themes', async ({ page }) => {
  for (const viewport of VIEWPORTS) {
    for (const theme of ['dark', 'light']) {
      await page.setViewportSize(viewport);
      await page.goto('/work/tomanote', { waitUntil: 'load' });
      await page.evaluate((value) => document.documentElement.setAttribute('data-theme', value), theme);
      await page.waitForTimeout(50);

      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflow, `${viewport.width}x${viewport.height} ${theme}`).toBeLessThanOrEqual(1);
    }
  }
});

test('no prohibited brand string is served on case study pages', async ({ page }) => {
  for (const slug of SLUGS) {
    const response = await page.goto(`/work/${slug}`, { waitUntil: 'domcontentloaded' });
    const html = ((await response?.text()) ?? '').toLowerCase();
    expect(html, slug).not.toContain('mixxy');
  }
});

test('custom cursor view hook is present on case study pages', async ({ page }) => {
  await page.goto('/work/tomanote', { waitUntil: 'load' });
  const count = await page.locator('[data-cursor="view"]').count();
  expect(count).toBeGreaterThan(0);
});
