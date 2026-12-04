import { expect, test, type Page } from '@playwright/test';

interface RingBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

interface Snapshot {
  cursorActive: number;
}

/** Centre and size of the cursor ring, in viewport coordinates. */
async function ringBox(page: Page): Promise<RingBox> {
  return page.locator('[data-cursor-ring]').evaluate((element) => {
    const rect = element.getBoundingClientRect();

    return {
      x: rect.left + rect.width / 2,
      y: rect.top + rect.height / 2,
      width: rect.width,
      height: rect.height,
    };
  });
}

async function cursorActive(page: Page): Promise<number> {
  return page.evaluate(() => {
    const audit = (window as unknown as { __ccAnimation?: { snapshot: () => Snapshot } })
      .__ccAnimation;

    return audit ? audit.snapshot().cursorActive : -1;
  });
}

async function openMenu(page: Page): Promise<void> {
  await page.locator('[data-menu-toggle]').click();
  await expect(page.locator('[data-menu]')).toHaveAttribute('aria-hidden', 'false');
  // The rows animate in with a stagger; measure them once they have settled.
  await page.waitForTimeout(1_200);
}

test('menu rows keep the ring on the pointer instead of pulling it to the row centre', async ({
  page,
}) => {
  await page.goto('/');
  await openMenu(page);

  // A middle row: the first one sits under the header bar.
  const link = page.locator('[data-menu] .menu-link').nth(3);
  const box = (await link.boundingBox())!;
  const pointer = { x: box.x + 64, y: box.y + box.height / 2 };

  const hitsRow = await page.evaluate(({ x, y }) => {
    return document.elementFromPoint(x, y)?.closest('.menu-link') !== null;
  }, pointer);
  expect(hitsRow).toBe(true);

  await page.mouse.move(pointer.x, pointer.y, { steps: 10 });

  await expect(page.locator('[data-cursor-root]')).toHaveAttribute('data-state', 'precise');
  await expect(page.locator('[data-cursor-root]')).toHaveAttribute('data-visible', 'true');

  await page.waitForTimeout(800);
  const ring = await ringBox(page);
  const drift = Math.hypot(ring.x - pointer.x, ring.y - pointer.y);

  // The row centre is far away, so a 55% pull would have thrown the ring across the row.
  const pullDistance = Math.abs(box.x + box.width / 2 - pointer.x) * 0.55;
  expect(pullDistance).toBeGreaterThan(120);
  expect(drift).toBeLessThan(24);

  // The ring must stay deliberately sized over the entry, not collapse to default.
  expect(ring.width).toBeGreaterThan(40);
  expect(ring.width).toBeLessThan(52);
});

test('the overlay chrome opts out of the magnetic pull and translation', async ({ page }) => {
  await page.goto('/');
  await openMenu(page);

  const toggle = page.locator('[data-menu] [data-theme-option="system"]');
  const box = (await toggle.boundingBox())!;
  const pointer = { x: box.x + box.width / 2, y: box.y + box.height / 2 };

  await page.mouse.move(pointer.x, pointer.y, { steps: 8 });

  await expect(page.locator('[data-cursor-root]')).toHaveAttribute('data-state', 'precise');

  await page.waitForTimeout(800);
  const ring = await ringBox(page);
  expect(Math.hypot(ring.x - pointer.x, ring.y - pointer.y)).toBeLessThan(24);

  // Magnetic translation is written inline by GSAP; the CSS hover transform is
  // not, so an empty inline transform proves the control was skipped.
  const inlineTransform = await toggle.evaluate((element) => element.style.transform.trim());

  expect(inlineTransform === '' || inlineTransform === 'none').toBe(true);
});

test('compact controls outside the menu keep the magnetic pull', async ({ page }) => {
  await page.goto('/');

  const button = page.locator('footer .btn').first();
  await button.evaluate((element) => element.scrollIntoView({ block: 'center', behavior: 'instant' }));
  await page.waitForTimeout(600);

  const box = (await button.boundingBox())!;
  const pointer = { x: box.x + 20, y: box.y + box.height / 2 };

  await page.mouse.move(pointer.x, pointer.y, { steps: 8 });

  await expect(page.locator('[data-cursor-root]')).toHaveAttribute('data-state', 'magnet');

  await page.waitForTimeout(800);
  const ring = await ringBox(page);
  const drift = Math.hypot(ring.x - pointer.x, ring.y - pointer.y);

  // Magnetism is still applied here: the ring leans towards the control centre.
  expect(drift).toBeGreaterThan(12);
});

test('menu keyboard navigation and active route states are unaffected', async ({ page }) => {
  await page.goto('/work');

  const toggle = page.locator('[data-menu-toggle]');
  await toggle.focus();
  await page.keyboard.press('Enter');

  await expect(toggle).toHaveAttribute('aria-expanded', 'true');
  await expect(page.locator('[data-menu]')).toHaveAttribute('aria-hidden', 'false');

  const active = page.locator('[data-menu] .menu-link[aria-current="page"]');
  await expect(active).toHaveCount(1);
  await expect(active).toHaveText(/Work/i);

  await page.waitForTimeout(700);
  await page.keyboard.press('Tab');
  const focusedHref = await page.evaluate(() => document.activeElement?.getAttribute('href'));
  expect(focusedHref).toMatch(/^\//);

  await page.keyboard.press('Escape');

  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  await expect(toggle).toBeFocused();
});

test('pointer listeners do not accumulate across view transitions', async ({ page }) => {
  await page.goto('/');
  await openMenu(page);

  await page.locator('[data-menu] a[href="/work"]').click();
  await page.waitForURL('**/work');
  const afterFirst = await cursorActive(page);

  await openMenu(page);
  await page.locator('[data-menu] a[href="/about"]').click();
  await page.waitForURL('**/about');
  const afterSecond = await cursorActive(page);

  await openMenu(page);
  await page.locator('[data-menu] a[href="/blog"]').click();
  await page.waitForURL('**/blog');
  const afterThird = await cursorActive(page);

  expect(afterFirst).toBe(1);
  expect(afterSecond).toBe(1);
  expect(afterThird).toBe(1);
});

test('a coarse pointer never initialises the custom cursor', async ({ page }) => {
  await page.addInitScript(() => {
    window.matchMedia = ((query: string) => ({
      matches: false,
      media: query,
      onchange: null,
      addEventListener: () => {},
      removeEventListener: () => {},
      addListener: () => {},
      removeListener: () => {},
      dispatchEvent: () => false,
    })) as unknown as typeof window.matchMedia;
  });

  await page.goto('/');

  const hasCustomCursor = await page.evaluate(() =>
    document.documentElement.classList.contains('has-custom-cursor'),
  );
  expect(hasCustomCursor).toBe(false);

  // The menu still opens and navigates without the custom cursor.
  await page.locator('[data-menu-toggle]').click();
  await expect(page.locator('[data-menu]')).toHaveAttribute('aria-hidden', 'false');
});

test.describe('reduced motion', () => {
  test.use({ reducedMotion: 'reduce' });

  test('keeps the native cursor and the static hover state', async ({ page }) => {
    await page.goto('/');

    const hasCustomCursor = await page.evaluate(() =>
      document.documentElement.classList.contains('has-custom-cursor'),
    );
    expect(hasCustomCursor).toBe(false);

    await page.locator('[data-menu-toggle]').click();
    await expect(page.locator('[data-menu]')).toHaveAttribute('aria-hidden', 'false');

    const links = page.locator('[data-menu] .menu-link');
    await expect(links).toHaveCount(7);
    await expect(links.first()).toBeVisible();
  });
});
