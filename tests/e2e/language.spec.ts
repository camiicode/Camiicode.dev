import { expect, test, type Page } from '@playwright/test';

const ROUTES = ['/', '/work', '/lab', '/about', '/resume', '/blog', '/contact'];

const CV_PDFS = {
  es: '/cv/Hoja%20de%20Vida%20-%20Camila%20Torres.pdf',
  en: '/cv/Curriculum%20Vitae%20-%20Camila%20Torres.pdf',
};

/** Marks the current document so a client-side navigation can be detected. */
async function stampDocument(page: Page): Promise<string> {
  const stamp = `stamp-${Date.now()}`;

  await page.evaluate((value) => {
    (window as unknown as { __ccDocument?: string }).__ccDocument = value;
  }, stamp);

  return stamp;
}

async function documentStamp(page: Page): Promise<string | undefined> {
  return page.evaluate(() => (window as unknown as { __ccDocument?: string }).__ccDocument);
}

async function openMenu(page: Page): Promise<void> {
  await page.locator('[data-menu-toggle]').click();
  await expect(page.locator('[data-menu]')).toHaveAttribute('aria-hidden', 'false');

  // The overlay hands focus to its first entry once the intro animation ends.
  // Waiting for that handoff keeps it from stealing focus from a control the
  // test focuses next, which otherwise races on slower runners.
  await expect(page.locator('[data-menu] .menu-link').first()).toBeFocused();
}

async function chooseLanguage(page: Page, language: 'es' | 'en'): Promise<void> {
  await openMenu(page);
  await page.locator(`[data-menu] [data-lang-option="${language}"]`).click();
  await page.keyboard.press('Escape');
}

test('serves the English baseline before any choice is made', async ({ page }) => {
  await page.goto('/');

  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await expect(page.locator('html')).toHaveAttribute('data-lang', 'en');
  await expect(page.locator('[data-menu] [data-lang-option="en"]')).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await expect(page.locator('[data-menu] [data-lang-option="es"]')).toHaveAttribute(
    'aria-pressed',
    'false',
  );
  await expect(page.locator('#top [data-cv-link]')).toHaveAttribute('href', CV_PDFS.en);
});

test('applies a stored language before the document is interactive', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('cc-lang', 'es'));

  await page.goto('/about', { waitUntil: 'domcontentloaded' });

  await expect(page.locator('html')).toHaveAttribute('lang', 'es');
  await expect(page.locator('html')).toHaveAttribute('data-lang', 'es');
});

test('the menu selector drives the document, the CV and the stored preference', async ({
  page,
}) => {
  await page.goto('/');

  await chooseLanguage(page, 'es');

  await expect(page.locator('html')).toHaveAttribute('lang', 'es');
  await expect(page.locator('html')).toHaveAttribute('data-lang', 'es');
  await expect(page.locator('[data-menu] [data-lang-option="es"]')).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await expect(page.locator('#top [data-cv-link]')).toHaveAttribute('href', CV_PDFS.es);
  await expect(page.locator('#top [data-cv-label]')).toHaveText('Download CV');
  await expect
    .poll(() => page.evaluate(() => localStorage.getItem('cc-lang')))
    .toBe('es');
});

test('the CV selector updates the same site-wide preference', async ({ page }) => {
  await page.goto('/');

  await page.locator('#top [data-cv-lang="es"]').click();

  await expect(page.locator('html')).toHaveAttribute('lang', 'es');
  await expect(page.locator('#top [data-cv-lang="es"]')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('[data-menu] [data-lang-option="es"]')).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await expect
    .poll(() => page.evaluate(() => localStorage.getItem('cc-lang')))
    .toBe('es');
});

test('the selection survives a reload on the same route', async ({ page }) => {
  await page.goto('/');

  await chooseLanguage(page, 'es');
  await page.reload();

  await expect(page.locator('html')).toHaveAttribute('lang', 'es');
  await expect(page.locator('[data-menu] [data-lang-option="es"]')).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await expect(page.locator('#top [data-cv-link]')).toHaveAttribute('href', CV_PDFS.es);
});

test('a client-side navigation keeps the language without reloading the document', async ({
  page,
}) => {
  await page.goto('/', { waitUntil: 'load' });

  await chooseLanguage(page, 'es');
  const stamp = await stampDocument(page);

  await page.locator('[data-primary-nav] a[href="/work"]').click();

  await expect(page).toHaveURL(/\/work$/);
  expect(await documentStamp(page)).toBe(stamp);
  await expect(page.locator('html')).toHaveAttribute('lang', 'es');
  await expect(page.locator('html')).toHaveAttribute('data-lang', 'es');
  await expect(page.locator('[data-menu] [data-lang-option="es"]')).toHaveAttribute(
    'aria-pressed',
    'true',
  );
});

test('history navigation keeps the language', async ({ page }) => {
  await page.goto('/');
  const stamp = await stampDocument(page);

  await chooseLanguage(page, 'es');
  await page.locator('[data-primary-nav] a[href="/lab"]').click();
  await expect(page).toHaveURL(/\/lab$/);

  await page.goBack();

  await expect(page).toHaveURL(/\/$/);
  expect(await documentStamp(page)).toBe(stamp);
  await expect(page.locator('html')).toHaveAttribute('lang', 'es');

  await page.goForward();

  await expect(page).toHaveURL(/\/lab$/);
  await expect(page.locator('html')).toHaveAttribute('lang', 'es');
});

test('every public route respects the stored preference', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  page.on('pageerror', (error) => errors.push(error.message));

  await page.addInitScript(() => localStorage.setItem('cc-lang', 'es'));

  for (const route of ROUTES) {
    await page.goto(route);

    await expect(page.locator('html'), route).toHaveAttribute('lang', 'es');
    await expect(page.locator('html'), route).toHaveAttribute('data-lang', 'es');
    await expect(page.locator('[data-menu] [data-lang-option="es"]'), route).toHaveAttribute(
      'aria-pressed',
      'true',
    );
  }

  expect(errors, errors.join('\n')).toEqual([]);
});

test('the selector is keyboard operable', async ({ page }) => {
  await page.goto('/');

  await openMenu(page);

  const spanish = page.locator('[data-menu] [data-lang-option="es"]');
  await spanish.focus();
  await page.keyboard.press('Enter');

  await expect(spanish).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('html')).toHaveAttribute('lang', 'es');

  const english = page.locator('[data-menu] [data-lang-option="en"]');
  await english.focus();
  await page.keyboard.press(' ');

  await expect(english).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
});

test('no language control leaves a console error or the prohibited string', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  page.on('pageerror', (error) => errors.push(error.message));

  await page.goto('/');
  await chooseLanguage(page, 'es');
  await page.locator('#top [data-cv-lang="en"]').click();
  await page.locator('[data-primary-nav] a[href="/about"]').click();

  await expect(page).toHaveURL(/\/about$/);
  expect(errors, errors.join('\n')).toEqual([]);
  expect((await page.content()).toLowerCase()).not.toContain('mixxy');
});
