import { existsSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

const ROOT = process.cwd();

describe('temporary reference files', () => {
  it('keeps temp-about.html and temp-lab.html in the repository root', () => {
    expect(existsSync(join(ROOT, 'temp-about.html'))).toBe(true);
    expect(existsSync(join(ROOT, 'temp-lab.html'))).toBe(true);
  });
});