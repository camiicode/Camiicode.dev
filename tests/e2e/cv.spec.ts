import { expect, test } from '@playwright/test';

const CV_PDFS = [
  '/cv/Hoja%20de%20Vida%20-%20Camila%20Torres.pdf',
  '/cv/Curriculum%20Vitae%20-%20Camila%20Torres.pdf',
];

test('both CV PDFs are reachable', async ({ request }) => {
  for (const path of CV_PDFS) {
    const response = await request.get(path);

    expect(response.status(), `${path} should return 200`).toBe(200);
    expect(response.headers()['content-type']).toContain('pdf');

    const body = await response.body();
    expect(body.subarray(0, 4).toString()).toBe('%PDF');
  }
});

test('CV language selector swaps the hero download and persists the choice', async ({ page }) => {
  await page.goto('/');

  const heroCv = page.locator('#top [data-cv-download]');
  const link = heroCv.locator('[data-cv-link]');
  const label = heroCv.locator('[data-cv-label]');

  await expect(link).toHaveAttribute('href', CV_PDFS[0]);
  await expect(label).toHaveText('Descargar CV');

  await heroCv.locator('[data-cv-lang="en"]').click();

  await expect(link).toHaveAttribute('href', CV_PDFS[1]);
  await expect(label).toHaveText('Download CV');
  await expect(heroCv.locator('[data-cv-lang="en"]')).toHaveAttribute('aria-pressed', 'true');
  await expect
    .poll(() => page.evaluate(() => localStorage.getItem('cc-cv-lang')))
    .toBe('en');

  await page.reload();

  const persistedLink = page.locator('#top [data-cv-download] [data-cv-link]');
  await expect(persistedLink).toHaveAttribute('href', CV_PDFS[1]);
});
