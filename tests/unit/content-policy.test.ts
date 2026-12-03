import { readdirSync, readFileSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';

import { describe, expect, it } from 'vitest';

const SRC = resolve(process.cwd(), 'src');
const SEARCHABLE = /\.(astro|css|js|json|jsx|scss|ts|tsx)$/;

// ROADMAP.md §1.3 and AGENTS.md §8: this brand must never reach public content.
const PROHIBITED_TERMS = ['mixxy'];

function collectSourceFiles(directory: string): string[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const absolute = join(directory, entry.name);

    if (entry.isDirectory()) return collectSourceFiles(absolute);
    if (entry.isFile() && SEARCHABLE.test(entry.name)) return [absolute];

    return [];
  });
}

describe('public content policy', () => {
  const files = collectSourceFiles(SRC);

  it('scans the application source', () => {
    expect(files.length).toBeGreaterThan(10);
  });

  it.each(PROHIBITED_TERMS)('never mentions %j in shipped source', (term) => {
    const offenders = files.filter((file) =>
      readFileSync(file, 'utf8').toLowerCase().includes(term),
    );

    expect(offenders.map((file) => relative(SRC, file))).toEqual([]);
  });
});
