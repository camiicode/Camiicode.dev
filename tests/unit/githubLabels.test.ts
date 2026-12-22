import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

const ROOT = process.cwd();

const read = (path: string): string => readFileSync(join(ROOT, path), 'utf8');
const exists = (path: string): boolean => existsSync(join(ROOT, path));

const PREFIXES = ['type:', 'area:', 'priority:', 'status:', 'release:'] as const;

const ALLOWED: Record<string, string[]> = {
  'type:': ['feature', 'bug', 'enhancement', 'documentation', 'testing', 'ci-cd', 'security', 'dependencies', 'chore'],
  'area:': ['ui-ux', 'motion-3d', 'routing', 'i18n', 'a11y', 'seo', 'content', 'architecture'],
  'priority:': ['critical', 'high', 'medium', 'low'],
  'status:': ['ready', 'in-progress', 'needs-review', 'blocked'],
  'release:': ['v0.2.0', 'v0.3.0', 'v0.4.0', 'v0.5.0', 'v0.6.0', 'v0.7.0', 'v0.8.0', 'v0.9.0', 'v1.0.0'],
};

const MANIFEST_CANDIDATES = ['scripts/github-labels.json', 'src/lib/githubLabels.ts'];

function findManifestPath(): string | null {
  for (const candidate of MANIFEST_CANDIDATES) {
    if (exists(candidate)) return candidate;
  }
  return null;
}

function loadLabels(): { name: string; color: string; category: string }[] {
  const path = findManifestPath();
  expect(path).not.toBeNull();
  if (path!.endsWith('.json')) {
    const raw = JSON.parse(read(path!));
    return Array.isArray(raw) ? raw : raw.labels;
  }
  // Fallback: parse a TS module by reading its JSON sibling.
  const raw = JSON.parse(read('scripts/github-labels.json'));
  return Array.isArray(raw) ? raw : raw.labels;
}

describe('github label taxonomy documentation', () => {
  const agents = exists('AGENTS.md') ? read('AGENTS.md') : '';
  const roadmap = exists('ROADMAP.md') ? read('ROADMAP.md') : '';

  it('documents the canonical prefixes in AGENTS.md', () => {
    for (const prefix of PREFIXES) {
      expect(agents).toContain(prefix);
    }
  });

  it('documents the allowed values in AGENTS.md', () => {
    for (const values of Object.values(ALLOWED)) {
      for (const value of values) {
        expect(agents).toContain(value);
      }
    }
  });

  it('mentions the manifest and sync script in AGENTS.md', () => {
    expect(agents).toContain('scripts/github-labels.json');
    expect(agents).toContain('scripts/sync-github-labels.mjs');
  });

  it('aligns ROADMAP.md Section 7 with the taxonomy', () => {
    // ROADMAP §7 must reference the taxonomy rather than a conflicting flat list.
    expect(roadmap).toContain('scripts/github-labels.json');
    expect(roadmap).toContain('AGENTS.md');
    // The old flat labels must not appear as the canonical list.
    const section7Match = roadmap.match(/# 7\. GitHub Agent Responsibilities[\s\S]*?(?=\n# 8\.)/);
    const section7 = section7Match ? section7Match[0] : '';
    expect(section7).not.toMatch(/^- `feature`$/m);
    expect(section7).not.toMatch(/^- `enhancement`$/m);
    expect(section7).not.toMatch(/^- `bug`$/m);
  });
});

describe('canonical label manifest', () => {
  const labels = loadLabels();

  it('exists in the repository', () => {
    expect(findManifestPath()).not.toBeNull();
  });

  it('contains labels across all five categories', () => {
    const categories = new Set(labels.map((label) => label.category));
    for (const category of ['type', 'area', 'priority', 'status', 'release']) {
      expect(categories.has(category)).toBe(true);
    }
  });

  it('has unique label names', () => {
    const names = labels.map((label) => label.name);
    expect(new Set(names).size).toBe(names.length);
  });

  it('uses lowercase label names', () => {
    for (const label of labels) {
      expect(label.name).toBe(label.name.toLowerCase());
    }
  });

  it('uses valid hex colors', () => {
    for (const label of labels) {
      expect(label.color).toMatch(/^#[0-9a-fA-F]{6}$/);
    }
  });

  it('matches the canonical allowed values', () => {
    for (const [prefix, values] of Object.entries(ALLOWED)) {
      const category = prefix.replace(':', '');
      const manifestValues = labels
        .filter((label) => label.category === category)
        .map((label) => label.name.slice(prefix.length));
      expect(manifestValues.sort()).toEqual([...values].sort());
    }
  });
});

describe('sync script', () => {
  it('supports --dry-run validation cleanly', () => {
    const scriptPath = exists('scripts/sync-github-labels.mjs')
      ? 'scripts/sync-github-labels.mjs'
      : 'scripts/sync-github-labels.ts';
    expect(exists(scriptPath)).toBe(true);
    const output = execFileSync(process.execPath, [scriptPath, '--dry-run'], {
      cwd: ROOT,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    expect(output).toMatch(/valid/i);
  });
});
