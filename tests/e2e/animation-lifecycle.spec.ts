import { expect, test, type Page } from '@playwright/test';

interface Snapshot {
  lenisCreated: number;
  lenisActive: number;
  cursorBinds: number;
  cursorUnbinds: number;
  cursorActive: number;
  threeCreated: number;
  threeDisposed: number;
  threeActive: number;
  resizeBinds: number;
  resizeUnbinds: number;
  scrollTriggers: number;
  mounted: boolean;
  generation: number;
  mounts: number;
}

type AnimatedWindow = Window & {
  __ccAnimation?: { snapshot: () => Snapshot };
};

const SUBPAGES = ['/work', '/lab', '/about', '/resume', '/blog', '/contact'];

async function snapshot(page: Page): Promise<Snapshot> {
  return page.evaluate(() => (window as AnimatedWindow).__ccAnimation!.snapshot());
}

async function navigateTo(page: Page, route: string): Promise<void> {
  await page.locator(`[data-primary-nav] a[href="${route}"]`).click();
  await page.waitForURL((url) => url.pathname === route);
}

function collectErrors(page: Page): string[] {
  const errors: string[] = [];

  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  page.on('pageerror', (error) => errors.push(error.message));

  return errors;
}

test('ten client-side navigations keep a single Lenis, cursor binding and page mount', async ({
  page,
}) => {
  const errors = collectErrors(page);

  await page.goto('/');
  await expect(page.locator('canvas')).toHaveCount(1);

  const home = await snapshot(page);
  const routes = ['/work', '/lab', '/about', '/resume', '/blog', '/contact', '/work', '/about', '/'];

  for (const route of routes) {
    await navigateTo(page, route);
  }

  const after = await snapshot(page);

  expect(after.lenisCreated).toBe(1);
  expect(after.lenisActive).toBe(1);
  expect(after.cursorActive).toBe(1);
  expect(after.mounts).toBe(routes.length + 1);
  expect(after.mounted).toBe(true);
  expect(after.scrollTriggers).toBe(home.scrollTriggers);
  expect(errors, errors.join('\n')).toEqual([]);
});

test('revisiting the same route does not accumulate scroll triggers', async ({ page }) => {
  await page.goto('/work');
  const first = await snapshot(page);

  for (let index = 0; index < 4; index += 1) {
    await navigateTo(page, '/lab');
    await navigateTo(page, '/work');
  }

  const last = await snapshot(page);

  expect(last.scrollTriggers).toBe(first.scrollTriggers);
  expect(last.generation).toBe(first.generation + 8);
});

test('routes without a canvas never initialize Three.js', async ({ page }) => {
  for (const route of SUBPAGES) {
    await page.goto(route);
    await expect(page.locator('canvas'), route).toHaveCount(0);

    const state = await snapshot(page);

    expect(state.threeCreated, route).toBe(0);
    expect(state.threeActive, route).toBe(0);
  }
});

test('leaving the hero disposes the scene and releases its WebGL context', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('canvas')).toHaveCount(1);

  const hero = await snapshot(page);
  expect(hero.threeCreated).toBe(1);
  expect(hero.threeActive).toBe(1);

  await navigateTo(page, '/work');
  await expect(page.locator('canvas')).toHaveCount(0);

  const after = await snapshot(page);

  expect(after.threeCreated).toBe(1);
  expect(after.threeDisposed).toBe(1);
  expect(after.threeActive).toBe(0);
});

test('coalesces resize bursts without leaking listeners', async ({ page }) => {
  const errors = collectErrors(page);

  await page.goto('/');
  await page.setViewportSize({ width: 1024, height: 800 });
  await page.setViewportSize({ width: 900, height: 900 });
  await page.waitForTimeout(400);

  const state = await snapshot(page);

  expect(state.resizeBinds).toBe(1);
  expect(state.resizeUnbinds).toBe(0);
  expect(errors, errors.join('\n')).toEqual([]);
});

test.describe('reduced motion', () => {
  test.use({ reducedMotion: 'reduce' });

  test('disables smooth scroll, the custom cursor and magnetic pulls', async ({ page }) => {
    await page.goto('/');

    const state = await snapshot(page);

    expect(state.lenisCreated).toBe(0);
    expect(state.lenisActive).toBe(0);
    await expect(page.locator('html')).not.toHaveClass(/has-custom-cursor/);

    // Point the real mouse at a magnetic target: with reduced motion there is
    // no listener, so nothing may move it.
    const magnetic = page.locator('[data-magnetic]').first();
    await magnetic.scrollIntoViewIfNeeded();
    const box = await magnetic.boundingBox();
    expect(box).not.toBeNull();

    await page.mouse.move(box!.x + box!.width / 2, box!.y + box!.height / 2);
    await page.mouse.move(box!.x + box!.width / 2 + 8, box!.y + box!.height / 2 + 5);
    await page.waitForTimeout(150);

    expect(await magnetic.evaluate((element) => element.style.transform)).toBe('');
  });
});

test('releases the smooth scroller when the preference changes at runtime', async ({ page }) => {
  await page.goto('/');

  await expect.poll(async () => (await snapshot(page)).lenisActive).toBe(1);

  await page.emulateMedia({ reducedMotion: 'reduce' });

  await expect.poll(async () => (await snapshot(page)).lenisActive).toBe(0);
  await expect(page.locator('html')).not.toHaveClass(/has-custom-cursor/);
  await expect
    .poll(async () => (await snapshot(page)).lenisCreated)
    .toBe(1);
});
