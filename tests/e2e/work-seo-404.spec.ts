import { expect, test } from '@playwright/test';

const SLUGS = ['tomanote', 'av-seguros-real', 'vera', 'joyeria-londres', 'kajja'];
const VIEWPORTS = [
  { width: 390, height: 844 },
  { width: 768, height: 1024 },
  { width: 1440, height: 900 },
];


test('work listing and case studies emit unique SEO metadata', async ({ page }) => {
  const urls = ['/work', ...SLUGS.map((slug) => `/work/${slug}`)];
  const titles = new Set<string>();
  const descriptions = new Set<string>();

  for (const url of urls) {
    await page.goto(url, { waitUntil: 'load' });

    const title = await page.title();
    const description = (await page.locator('meta[name="description"]').getAttribute('content')) ?? '';
    const canonical = (await page.locator('link[rel="canonical"]').getAttribute('href')) ?? '';
    const ogTitle = (await page.locator('meta[property="og:title"]').getAttribute('content')) ?? '';
    const ogDescription = (await page.locator('meta[property="og:description"]').getAttribute('content')) ?? '';
    const ogUrl = (await page.locator('meta[property="og:url"]').getAttribute('content')) ?? '';
    const ogType = (await page.locator('meta[property="og:type"]').getAttribute('content')) ?? '';
    const ogImage = (await page.locator('meta[property="og:image"]').getAttribute('content')) ?? '';
    const twitterCard = (await page.locator('meta[name="twitter:card"]').getAttribute('content')) ?? '';

    expect(title.length).toBeGreaterThan(0);
    expect(description.length).toBeGreaterThan(20);
    expect(canonical).toBe(`https://camiicode.dev${url}`);
    expect(ogTitle.length).toBeGreaterThan(0);
    expect(ogDescription.length).toBeGreaterThan(0);
    expect(ogUrl).toBe(`https://camiicode.dev${url}`);
    expect(ogType.length).toBeGreaterThan(0);
    expect(ogImage.length).toBeGreaterThan(0);
    expect(twitterCard.length).toBeGreaterThan(0);

    titles.add(title);
    descriptions.add(description);
  }

  expect(titles.size).toBe(urls.length);
  expect(descriptions.size).toBe(urls.length);
});

test('case study pages emit valid JSON-LD', async ({ page }) => {
  for (const slug of SLUGS) {
    await page.goto(`/work/${slug}`, { waitUntil: 'load' });

    const jsonLdText = await page.locator('script[type="application/ld+json"]').first().textContent();
    expect(jsonLdText).toBeTruthy();

    const data = JSON.parse(jsonLdText ?? '{}');
    expect(data['@context']).toBe('https://schema.org');
    expect(['CreativeWork', 'SoftwareApplication']).toContain(data['@type']);
    expect(data.name).toBeTruthy();
    expect(data.description).toBeTruthy();
    expect(data.author).toEqual({ '@type': 'Person', name: 'Camila Fernanda' });
    expect(Array.isArray(data.keywords)).toBe(true);
    expect(data.url).toBe(`https://camiicode.dev/work/${slug}`);

    if (slug === 'kajja') {
      expect(data.sameAs).toContain('https://kajja.online');
    } else {
      expect(data.sameAs).toBeUndefined();
    }

    expect(data).not.toHaveProperty('aggregateRating');
    expect(data).not.toHaveProperty('review');
  }
});

test('sitemap includes /work and all case study URLs', async ({ page }) => {
  const response = await page.goto('/sitemap-0.xml', { waitUntil: 'load' });
  expect(response?.status()).toBe(200);
  const xml = (await response?.text()) ?? '';

  expect(xml).toContain('https://camiicode.dev/work');
  for (const slug of SLUGS) {
    expect(xml).toContain(`https://camiicode.dev/work/${slug}`);
  }
});

test('editorial 404 renders for unknown routes', async ({ page }) => {
  const response = await page.goto('/work/non-existent-project', { waitUntil: 'load' });
  expect(response?.status()).toBe(404);

  await expect(page.locator('h1')).toHaveCount(1);
  await expect(page.locator('body')).toContainText('404');
  await expect(page.locator('[data-not-found] a[href="/work"]')).toBeVisible();
  await expect(page.locator('[data-not-found] a[href="/"]')).toBeVisible();

  const suggestions = page.locator('[data-404-suggestion]');
  const count = await suggestions.count();
  expect(count).toBeGreaterThan(0);
  expect(count).toBeLessThanOrEqual(3);

  const noindex = await page.locator('meta[name="robots"]').getAttribute('content');
  expect(noindex).toContain('noindex');

  const cursorCount = await page.locator('[data-cursor="view"]').count();
  expect(cursorCount).toBeGreaterThan(0);
});

test('404 is responsive and theme-safe', async ({ page }) => {
  for (const viewport of VIEWPORTS) {
    for (const theme of ['dark', 'light']) {
      await page.setViewportSize(viewport);
      await page.goto('/unknown-route', { waitUntil: 'load' });
      await page.evaluate((value) => document.documentElement.setAttribute('data-theme', value), theme);
      await page.waitForTimeout(50);

      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflow, `${viewport.width}x${viewport.height} ${theme}`).toBeLessThanOrEqual(1);
    }
  }
});

test('404 contains no prohibited brand string', async ({ page }) => {
  const response = await page.goto('/work/non-existent-project', { waitUntil: 'domcontentloaded' });
  const html = ((await response?.text()) ?? '').toLowerCase();
  expect(html).not.toContain('mixxy');
});
