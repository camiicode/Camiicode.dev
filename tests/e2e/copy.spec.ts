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

const ALLOWED_PHRASES = [
  'Camila Fernanda Torres Parra',
  'Camila Torres',
  'Medellín',
  'Joyería Londres',
  'La voz de la verdad',
];

const SPANISH_MARKERS = [
  'Inicio',
  'Trabajo',
  'Sobre mí',
  'Contacto',
  'Navegación',
  'Saltar',
  'Volver',
  'Currículum',
  'Descargar',
  'Proyectos',
  'Construimos',
  'Hablemos',
  'derechos reservados',
  'Años de experiencia',
  'Productos en producción',
  'En desarrollo',
  'Caso de estudio',
  'Autodidacta',
  'Disponible para',
  'Todavía',
  'Artículo',
  'Redes sociales',
  'Abrir menú',
  'Cerrar menú',
];

async function visibleCopy(page: Page): Promise<string> {
  const text = await page.locator('body').innerText();

  return ALLOWED_PHRASES.reduce((copy, allowed) => copy.split(allowed).join(''), text);
}

async function metadata(page: Page): Promise<{ title: string; description: string }> {
  return page.evaluate(() => ({
    title: document.title,
    description:
      document.querySelector<HTMLMetaElement>('meta[name="description"]')?.content ?? '',
  }));
}

test('every public route declares English and renders no Spanish copy', async ({ page }) => {
  for (const route of PUBLIC_ROUTES) {
    await page.goto(route, { waitUntil: 'load' });

    expect(
      await page.evaluate(() => document.documentElement.lang),
      `${route} must declare English`,
    ).toBe('en');

    const copy = await visibleCopy(page);

    SPANISH_MARKERS.forEach((marker) => {
      expect(copy, `${route} still renders "${marker}"`).not.toContain(marker);
    });

    expect(copy, `${route} still renders Spanish diacritics`).not.toMatch(
      /[áéíóúÁÉÍÓÚÑ¿¡]/,
    );
  }
});

test('the 404 page is in English too', async ({ page }) => {
  await page.goto('/this-route-does-not-exist', { waitUntil: 'load' });

  expect(await page.evaluate(() => document.documentElement.lang)).toBe('en');
  await expect(page.locator('h1')).toHaveText('Page not found.');
  await expect(page.locator('[data-not-found]')).toContainText(
    'The route you are looking for does not exist or has moved.',
  );
  await expect(page.getByRole('link', { name: 'Back to home' })).toHaveAttribute('href', '/');

  const copy = await visibleCopy(page);
  expect(copy).not.toMatch(/[áéíóúÁÉÍÓÚÑ¿¡]/);
});

test('every route has a unique English title and description', async ({ page }) => {
  const titles: string[] = [];
  const descriptions: string[] = [];

  for (const route of PUBLIC_ROUTES) {
    await page.goto(route, { waitUntil: 'domcontentloaded' });

    const { title, description } = await metadata(page);

    expect(title, `${route} title`).toContain('Camiicode');
    expect(description.length, `${route} description`).toBeGreaterThan(20);
    expect(description, `${route} description`).not.toMatch(/[áéíóúÁÉÍÓÚÑ¿¡]/);

    titles.push(title);
    descriptions.push(description);
  }

  expect(new Set(titles).size, titles.join('\n')).toBe(titles.length);
  expect(new Set(descriptions).size, descriptions.join('\n')).toBe(descriptions.length);
});

test('the shared shell exposes English labels and accessible names', async ({ page }) => {
  await page.goto('/');

  await expect(page.getByRole('link', { name: 'Skip to content' })).toBeVisible();
  await expect(page.locator('[data-primary-nav]')).toHaveAttribute(
    'aria-label',
    'Primary navigation',
  );
  await expect(page.locator('[data-menu] .site-menu__nav')).toHaveAttribute(
    'aria-label',
    'Main menu',
  );
  await expect(page.locator('[data-footer-nav]')).toHaveAttribute(
    'aria-label',
    'Site navigation',
  );

  const menuLinks = page.locator('[data-menu] [data-nav-link]');
  await expect(menuLinks).toHaveText(['Home', 'Work', 'LAB', 'About', 'CV', 'Blog', 'Contact']);

  const toggle = page.locator('[data-menu-toggle]');
  await expect(toggle).toHaveAttribute('aria-label', 'Open menu');

  await toggle.click();
  await expect(page.locator('[data-menu]')).toHaveAttribute('aria-hidden', 'false');
  await expect(toggle).toHaveAttribute('aria-label', 'Close menu');

  await expect(page.locator('[data-menu] .theme-switch')).toHaveAttribute('aria-label', 'Theme');
  await expect(page.locator('[data-menu] [data-theme-option="system"]')).toBeChecked();
  await expect(page.locator('[data-menu] .social-row')).toHaveAttribute(
    'aria-label',
    'Social links',
  );

  await expect(page.locator('footer .section-title')).toHaveText('Shall we build something?');
  await expect(page.locator('footer')).toContainText('All rights reserved.');
});

test('the footer navigation and social links are English', async ({ page }) => {
  await page.goto('/');

  const footerLinks = page.locator('[data-footer-nav] a');
  await expect(footerLinks).toHaveText(['Home', 'Work', 'LAB', 'About', 'CV', 'Blog', 'Contact']);

  await expect(page.locator('footer nav[aria-label="Social links"]')).toBeVisible();
  await expect(page.getByRole('link', { name: 'Página de contacto' })).toHaveCount(0);
  await expect(page.locator('footer')).toContainText('Contact page');
});

test('every page heading, eyebrow and lead reads in English', async ({ page }) => {
  const expected: Array<[string, string]> = [
    ['/work', 'Products in production.'],
    ['/lab', 'In continuous development.'],
    ['/about', 'Self-taught since fourteen.'],
    ['/resume', 'CV.'],
    ['/blog', 'Notes from the build.'],
    ['/contact', 'Shall we build something?'],
  ];

  for (const [route, heading] of expected) {
    await page.goto(route, { waitUntil: 'load' });

    await expect(page.locator('h1'), route).toHaveText(heading);
    await expect(page.locator('.eyebrow').first(), route).not.toHaveText('');
  }

  await page.goto('/');
  await expect(page.locator('#about .section-title')).toHaveText('Self-taught since fourteen.');
  await expect(page.locator('#projects .section-title')).toHaveText('Products in production.');
  await expect(page.locator('#studio .section-title')).toHaveText(
    'In continuous development.',
  );
});

test('the CV selector still offers the Spanish and English files in English UI', async ({
  page,
}) => {
  await page.goto('/');

  const cv = page.locator('#top [data-cv-download]');
  const link = cv.locator('[data-cv-link]');

  await expect(cv.locator('.cv-download__langs')).toHaveAttribute('aria-label', 'CV language');
  await expect(cv.locator('[data-cv-lang="es"]')).toHaveAttribute(
    'aria-label',
    'Resume in Spanish',
  );
  await expect(cv.locator('[data-cv-lang="en"]')).toHaveAttribute(
    'aria-label',
    'Resume in English',
  );

  await cv.locator('[data-cv-lang="es"]').click();

  await expect(link).toHaveAttribute('href', '/cv/Hoja%20de%20Vida%20-%20Camila%20Torres.pdf');
  await expect(cv.locator('[data-cv-label]')).toHaveText('Download CV');
  await expect(link).toHaveAttribute('aria-label', 'Download resume in Spanish (PDF)');

  await cv.locator('[data-cv-lang="en"]').click();

  await expect(link).toHaveAttribute(
    'href',
    '/cv/Curriculum%20Vitae%20-%20Camila%20Torres.pdf',
  );
  await expect(cv.locator('[data-cv-label]')).toHaveText('Download CV');
  await expect(link).toHaveAttribute('aria-label', 'Download resume in English (PDF)');
});

test('the prohibited brand never reaches rendered pages or metadata', async ({ page }) => {
  for (const route of PUBLIC_ROUTES) {
    await page.goto(route, { waitUntil: 'domcontentloaded' });

    const html = (await page.content()).toLowerCase();
    expect(html, route).not.toContain('mixxy');
  }
});
