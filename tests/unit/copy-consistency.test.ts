import { readdirSync, readFileSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';

import { describe, expect, it } from 'vitest';

import { CV_VARIANTS } from '../../src/lib/cv';
import { FEATURED_PROJECTS, STATS, STUDIO_PROJECTS } from '../../src/lib/content';
import { NAV_ITEMS } from '../../src/lib/routes';

const SRC = resolve(process.cwd(), 'src');
const SEARCHABLE = /\.(astro|css|js|json|jsx|scss|ts|tsx)$/;

/**
 * Strings that are allowed to stay as written: proper nouns, the Spanish CV
 * filename and the bilingual CV document labels.
 */
const ALLOWED_STRINGS = [
  'Camila Fernanda Torres Parra',
  'Camila Torres',
  'Medellín',
  'Joyería Londres',
  'La voz de la verdad',
  '/cv/Hoja%20de%20Vida%20-%20Camila%20Torres.pdf',
  'Hoja de Vida - Camila Torres.pdf',
];

/**
 * The specification of "no Spanish left": every marker below was present in the
 * interface before this baseline. Matching is case-insensitive and literal.
 */
const SPANISH_MARKERS = [
  'inicio',
  'trabajo',
  'sobre mí',
  'contacto',
  'navegación',
  'saltar',
  'menú',
  'volver',
  'currículum',
  'descargar',
  'proyectos',
  'construimos',
  'hablemos',
  'derechos reservados',
  'años de experiencia',
  'productos en producción',
  'en desarrollo',
  'labs en desarrollo',
  'caso de estudio',
  'autodidacta',
  'disponible para',
  'notas',
  'artículo',
  'redes sociales',
  'idioma del cv',
  'abrir menú',
  'cerrar menú',
  'activar modo',
  'correo',
  'formulario',
  'empecé',
  'la narrativa',
  'todavía',
  'hoja de vida',
  'a la web',
  'idioma',
];

function collectSourceFiles(directory: string): string[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const absolute = join(directory, entry.name);

    if (entry.isDirectory()) return collectSourceFiles(absolute);
    if (entry.isFile() && SEARCHABLE.test(entry.name)) return [absolute];

    return [];
  });
}

/**
 * Removes the allowed proper nouns and file names before the Spanish scan.
 * Longest first, so `Camila Torres` cannot eat the inside of a file name.
 */
function stripAllowed(source: string): string {
  return [...ALLOWED_STRINGS]
    .sort((a, b) => b.length - a.length)
    .reduce((text, allowed) => text.split(allowed).join(''), source);
}

const FILES = collectSourceFiles(SRC);

describe('English copy baseline', () => {
  it('scans the application source', () => {
    expect(FILES.length).toBeGreaterThan(10);
  });

  it.each(FILES.map((file) => [relative(SRC, file), file]))(
    'leaves no Spanish UI marker in src/%s',
    (_name, file) => {
      const source = stripAllowed(readFileSync(file, 'utf8')).toLowerCase();

      SPANISH_MARKERS.forEach((marker) => {
        expect(source, `${relative(SRC, file)} still contains "${marker}"`).not.toContain(marker);
      });
    },
  );

  it.each(FILES.map((file) => [relative(SRC, file), file]))(
    'leaves no Spanish diacritic in src/%s outside the allowed proper nouns',
    (_name, file) => {
      const source = stripAllowed(readFileSync(file, 'utf8'));

      expect(source, relative(SRC, file)).not.toMatch(/[áéíóúÁÉÍÓÚÑ¿¡]/);
    },
  );

  it('declares English as the document language', () => {
    const layout = readFileSync(join(SRC, 'layouts/BaseLayout.astro'), 'utf8');

    expect(layout).toMatch(/<html\s+lang="en"/);
    expect(layout).toContain("dataset.lang = language");
  });

  it('labels every navigation entry in English', () => {
    expect(NAV_ITEMS.map((item) => item.label)).toEqual([
      'Home',
      'Work',
      'LAB',
      'About',
      'CV',
      'Blog',
      'Contact',
    ]);
  });

  it('keeps the summary copy in English', () => {
    expect(STATS.map((stat) => stat.label)).toEqual([
      'Years of experience',
      'Products in production',
      'Labs in development',
    ]);

    expect(STUDIO_PROJECTS.map((project) => project.meta)).toEqual([
      'Active',
      'POS',
      'TS/JS God Simulator',
      'Artisanal Marketplace Colombia',
    ]);

    expect(FEATURED_PROJECTS.map((project) => project.meta)).toEqual([
      'Product · AI · Web',
      'Platform · Full-Stack',
      'La voz de la verdad · Media',
      'E-commerce · Retail',
      'E-commerce · Retail',
    ]);
  });

  it('keeps the CV selector bilingual while the interface copy is English', () => {
    expect(CV_VARIANTS.es.file).toBe('/cv/Hoja%20de%20Vida%20-%20Camila%20Torres.pdf');
    expect(CV_VARIANTS.en.file).toBe('/cv/Curriculum%20Vitae%20-%20Camila%20Torres.pdf');

    // The visible call to action is interface copy, so both variants are English.
    expect(CV_VARIANTS.es.label).toBe('Download CV');
    expect(CV_VARIANTS.en.label).toBe('Download CV');
    expect(CV_VARIANTS.es.ariaLabel).toBe('Download resume in Spanish (PDF)');
    expect(CV_VARIANTS.en.ariaLabel).toBe('Download resume in English (PDF)');
  });

  it('never mentions the prohibited brand in any source file', () => {
    const offenders = FILES.filter((file) =>
      readFileSync(file, 'utf8').toLowerCase().includes('mixxy'),
    );

    expect(offenders.map((file) => relative(SRC, file))).toEqual([]);
  });
});
