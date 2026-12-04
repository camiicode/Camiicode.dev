import { expect, test, type Page } from '@playwright/test';

const PUBLIC_ROUTES = [
  '/',
  '/work',
  '/work/tomanote',
  '/lab',
  '/lab/kajja',
  '/about',
  '/resume',
  '/blog',
  '/contact',
];

/** Interactive surfaces every page shell renders, including the overlay and the footer. */
const INTERACTIVE_SAMPLES = [
  'header.site-header a[href]',
  '.site-nav__link',
  '.menu-toggle',
  '[data-menu] .menu-link',
  '[data-menu] .lang-option',
  '[data-menu] .theme-switch__input',
  '[data-menu] .social-icon',
  '.cv-lang',
  'footer .btn',
  'footer .social-link',
];

async function customCursorActive(page: Page): Promise<boolean> {
  return page.evaluate(() =>
    document.documentElement.classList.contains('has-custom-cursor'),
  );
}

/** Every element that still resolves to the native pointer, with a readable path. */
async function pointerLeaks(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    return Array.from(document.querySelectorAll<HTMLElement>('*'))
      .filter((element) => getComputedStyle(element).cursor === 'pointer')
      .map((element) => `${element.tagName.toLowerCase()}.${element.className}`.slice(0, 80));
  });
}

async function computedCursors(
  page: Page,
  selectors: string[],
): Promise<Record<string, string>> {
  return page.evaluate((list) => {
    const cursors: Record<string, string> = {};

    for (const selector of list) {
      const element = document.querySelector<HTMLElement>(selector);
      cursors[selector] = element ? getComputedStyle(element).cursor : 'missing';
    }

    return cursors;
  }, selectors);
}

async function cursorActiveListeners(page: Page): Promise<number> {
  return page.evaluate(() => {
    const audit = (window as unknown as { __ccAnimation?: { snapshot: () => { cursorActive: number } } })
      .__ccAnimation;

    return audit ? audit.snapshot().cursorActive : -1;
  });
}

test('every public route runs interactive surfaces under the custom cursor', async ({ page }) => {
  for (const route of PUBLIC_ROUTES) {
    await page.goto(route, { waitUntil: 'load' });

    await expect(page.locator('html'), `${route} must activate the custom cursor`).toHaveClass(
      /has-custom-cursor/,
    );

    const leaks = await pointerLeaks(page);
    expect(leaks, `${route} must not leak the native pointer`).toEqual([]);

    const cursors = await computedCursors(page, INTERACTIVE_SAMPLES);
    const missing = Object.entries(cursors)
      .filter(([, cursor]) => cursor === 'missing')
      .map(([selector]) => selector);
    expect(missing, `${route} must render the sampled controls`).toEqual([]);

    Object.entries(cursors).forEach(([selector, cursor]) => {
      expect(cursor, `${route} → ${selector}`).toBe('none');
    });
  }
});

test('the 404 page runs under the custom cursor too', async ({ page }) => {
  const response = await page.goto('/this-route-does-not-exist', { waitUntil: 'load' });

  expect(response?.status()).toBe(404);
  await expect(page.locator('[data-not-found]')).toBeVisible();

  const leaks = await pointerLeaks(page);
  expect(leaks).toEqual([]);
});

test('the full-screen menu and the footer keep the custom cursor', async ({ page }) => {
  await page.goto('/');

  await page.locator('[data-menu-toggle]').click();
  await expect(page.locator('[data-menu]')).toHaveAttribute('aria-hidden', 'false');

  const cursors = await computedCursors(page, [
    '[data-menu] .menu-link',
    '[data-menu] .lang-option',
    '[data-menu] .theme-switch__input',
    '[data-menu] .social-icon',
    'footer .btn',
    'footer .social-link',
  ]);

  Object.entries(cursors).forEach(([selector, cursor]) => {
    expect(cursor, selector).toBe('none');
  });

  expect(await pointerLeaks(page)).toEqual([]);
});

test('class and data-attribute surfaces activate their custom cursor state', async ({ page }) => {
  await page.goto('/');

  // An <article data-cursor="view"> wrapping the tilted card.
  const card = page.locator('[data-cursor="view"]').first();
  await card.evaluate((element) => element.scrollIntoView({ block: 'center' }));
  await page.waitForTimeout(500);
  const cardBox = (await card.boundingBox())!;

  await page.mouse.move(cardBox.x + cardBox.width / 2, cardBox.y + cardBox.height / 2, {
    steps: 8,
  });

  await expect(page.locator('[data-cursor-root]')).toHaveAttribute('data-state', 'view');
  expect((await computedCursors(page, ['[data-cursor="view"]']))['[data-cursor="view"]']).toBe(
    'none',
  );

  // A LAB card is only marked with `data-tilt`: it must still resolve.
  const tilted = page.locator('.section--lab [data-tilt]').first();
  await tilted.evaluate((element) => element.scrollIntoView({ block: 'center' }));
  await page.waitForTimeout(500);
  const tiltedBox = (await tilted.boundingBox())!;

  await page.mouse.move(
    tiltedBox.x + tiltedBox.width / 2,
    tiltedBox.y + tiltedBox.height / 2,
    { steps: 8 },
  );

  await expect(page.locator('[data-cursor-root]')).toHaveAttribute('data-state', 'magnet');
});

test('text entry keeps its native caret while the custom cursor is active', async ({ page }) => {
  await page.goto('/');

  await page.evaluate(() => {
    const host = document.createElement('div');
    host.id = 'cursor-form-probe';
    host.innerHTML = `
      <input type="text" id="probe-text" aria-label="Name" />
      <textarea id="probe-textarea" aria-label="Message"></textarea>
      <select id="probe-select" aria-label="Language"><option>EN</option></select>
      <div id="probe-editable" contenteditable="true">Draft</div>
      <input type="checkbox" id="probe-checkbox" aria-label="Notify" />
    `;
    document.body.append(host);
  });

  const cursors = await computedCursors(page, [
    '#probe-text',
    '#probe-textarea',
    '#probe-select',
    '#probe-editable',
    '#probe-checkbox',
  ]);

  expect(cursors['#probe-text']).toBe('text');
  expect(cursors['#probe-textarea']).toBe('text');
  expect(cursors['#probe-editable']).toBe('text');
  expect(cursors['#probe-select']).toBe('default');
  expect(cursors['#probe-checkbox']).toBe('none');

  const input = page.locator('#probe-text');
  await input.evaluate((element) => element.scrollIntoView({ block: 'center' }));
  const box = (await input.boundingBox())!;

  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2, { steps: 6 });

  await expect(page.locator('[data-cursor-root]')).toHaveAttribute('data-state', 'default');
});

test('a coarse pointer keeps every native cursor', async ({ page }) => {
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

  expect(await customCursorActive(page)).toBe(false);

  const cursors = await computedCursors(page, [
    'header.site-header a[href]',
    '.menu-toggle',
    '[data-menu] .lang-option',
    '[data-menu] .theme-switch__input',
    '[data-menu] .social-icon',
    '.cv-lang',
    'footer .btn',
    'footer .social-link',
  ]);

  Object.entries(cursors).forEach(([selector, cursor]) => {
    expect(cursor, `${selector} must keep the native pointer`).toBe('pointer');
  });
});

test.describe('reduced motion', () => {
  test.use({ reducedMotion: 'reduce' });

  test('keeps every native cursor', async ({ page }) => {
    await page.goto('/');

    expect(await customCursorActive(page)).toBe(false);

    const cursors = await computedCursors(page, [
      'header.site-header a[href]',
      '.menu-toggle',
      '.theme-switch__input',
      '.cv-lang',
      'footer .social-link',
    ]);

    Object.entries(cursors).forEach(([selector, cursor]) => {
      expect(cursor, `${selector} must keep the native pointer`).toBe('pointer');
    });
  });
});

test('repeated view transitions keep one cursor root and one pointer binding', async ({ page }) => {
  await page.goto('/');

  for (const destination of ['/work', '/about', '/lab', '/contact']) {
    await page.locator('[data-menu-toggle]').click();
    await page.locator(`[data-menu] a[href="${destination}"]`).click();
    await page.waitForURL(`**${destination}`);

    await expect(page.locator('html')).toHaveClass(/has-custom-cursor/);
    await expect(page.locator('[data-cursor-root]')).toHaveCount(1);
    expect(await cursorActiveListeners(page), destination).toBe(1);
  }
});
