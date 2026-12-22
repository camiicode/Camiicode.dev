import { readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

import { describe, expect, it } from 'vitest';

const ROOT = process.cwd();
const read = (path: string): string => readFileSync(join(ROOT, path), 'utf8');

function collectSourceFiles(directory: string): string[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const absolute = join(directory, entry.name);

    if (entry.isDirectory()) return collectSourceFiles(absolute);
    if (entry.isFile()) return [absolute];

    return [];
  });
}

describe('Hero positioning headline', () => {
  const hero = read('src/components/astro/Hero.astro');

  it('uses the updated positioning headline', () => {
    expect(hero).toContain('AI Engineer &');
    expect(hero).toContain('Full Stack Developer');
  });

  it('retires the old headline', () => {
    expect(hero).not.toContain('Creative Web');
  });

  it('leaves no retired headline in source UI copy', () => {
    const files = collectSourceFiles(resolve(ROOT, 'src')).filter((file) =>
      /\.(astro|css|js|json|jsx|scss|ts|tsx)$/.test(file),
    );

    const offenders = files.filter((file) =>
      readFileSync(file, 'utf8').toLowerCase().includes('creative web'),
    );

    expect(offenders.map((file) => file.replace(`${ROOT}\\`, '').replaceAll('\\', '/'))).toEqual([]);
  });
});