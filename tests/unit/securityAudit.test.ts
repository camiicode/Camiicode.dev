import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

const ROOT = process.cwd();
const LOCKFILE_PATH = 'pnpm-lock.yaml';
const MANIFEST_PATH = 'package.json';
const NPMRC_PATH = '.npmrc';
const AUDIT_PATH = 'docs/SECURITY_AUDIT.md';

const read = (path: string): string => readFileSync(join(ROOT, path), 'utf8');
const exists = (path: string): boolean => existsSync(join(ROOT, path));

interface Finding {
  package: string;
  severity: 'high' | 'moderate' | 'low';
  advisories: string[];
  /** Lowest version that contains the fix for every advisory listed above. */
  patched: string;
}

/**
 * AGENTS.md §9 and ROADMAP.md §5 (milestone-0.1.7): every advisory recorded in the
 * baseline audit. The table is the regression guard — it must keep resolving at or
 * above the patched version, so a future downgrade fails this suite.
 */
const FINDINGS: Finding[] = [
  {
    package: 'astro',
    severity: 'moderate',
    advisories: ['GHSA-98hj-9722-w3j8', 'GHSA-r3h5-4585-7x3w', 'GHSA-mpr7-6m5w-76rw', 'GHSA-mh32-jxcr-mh9f'],
    patched: '7.4.7',
  },
  {
    package: 'devalue',
    severity: 'high',
    advisories: [
      'GHSA-j22f-vq7h-c4qm',
      'GHSA-mcm9-63f2-9j32',
      'GHSA-x5rw-q4pp-hg5g',
      'GHSA-r9w8-h9r3-54w4',
      'GHSA-hx4r-w6wj-j8fg',
      'GHSA-4q55-j62x-fr9h',
      'GHSA-wf3x-273g-mvxv',
    ],
    patched: '5.9.3',
  },
  {
    package: 'sharp',
    severity: 'high',
    advisories: ['GHSA-wq5f-xc86-pv6w'],
    patched: '0.35.5',
  },
  {
    package: 'smol-toml',
    severity: 'moderate',
    advisories: ['GHSA-r4xh-jqrq-34v2'],
    patched: '1.9.0',
  },
  {
    package: 'source-map-js',
    severity: 'high',
    advisories: ['GHSA-68fv-2mgg-jv7q'],
    patched: '1.2.2',
  },
  {
    package: 'undici',
    severity: 'high',
    advisories: [
      'GHSA-4w7w-5xrc-9h26',
      'GHSA-2m5v-pch6-74hx',
      'GHSA-qrxm-fqhp-jwvm',
      'GHSA-xjj6-f33q-929c',
      'GHSA-rfgv-xxqx-mfg5',
      'GHSA-w293-vg96-wgc3',
      'GHSA-vp8m-p9jh-q5pm',
      'GHSA-3wwx-pv8p-q78v',
      'GHSA-pmjh-fq2x-6v4x',
      'GHSA-3xpg-4rpp-hhhm',
      'GHSA-2jfj-6hjv-fm6j',
      'GHSA-rx4f-c7p8-82vq',
      'GHSA-4qv8-2p9j-2685',
      'GHSA-f72v-6w45-q472',
      'GHSA-9fm3-97px-rjf6',
      'GHSA-55wc-3pg8-jfw6',
      'GHSA-r53p-7pc4-xj5r',
      'GHSA-2gqq-gqf2-x968',
      'GHSA-8436-99hf-9mmv',
    ],
    patched: '8.12.2',
  },
  {
    package: 'vite',
    severity: 'high',
    advisories: [
      'GHSA-587h-7wmj-h5pm',
      'GHSA-698v-4r3x-3vcv',
      'GHSA-r825-w8mm-5pxw',
      'GHSA-rq7h-c2jc-7f22',
      'GHSA-vfpm-58rq-9qcg',
      'GHSA-9jrq-w75r-8gcw',
    ],
    patched: '8.2.4',
  },
  {
    package: 'zod',
    severity: 'high',
    advisories: ['GHSA-mrhx-c7xc-m3w5'],
    patched: '4.6.6',
  },
];

/** Compares two `major.minor.patch[-prerelease]` strings. */
function compareVersions(left: string, right: string): number {
  const parse = (value: string): number[] =>
    value.split('-')[0].split('.').map((part) => Number.parseInt(part, 10));

  const a = parse(left);
  const b = parse(right);

  for (let index = 0; index < Math.max(a.length, b.length); index += 1) {
    const difference = (a[index] ?? 0) - (b[index] ?? 0);

    if (difference !== 0) return difference;
  }

  // A prerelease sorts below its matching release.
  if (left.includes('-') && !right.includes('-')) return -1;
  if (!left.includes('-') && right.includes('-')) return 1;

  return 0;
}

/** Every version of `name` resolved in the lockfile, across packages and snapshots. */
function resolvedVersions(lockfile: string, name: string): string[] {
  const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const matches = lockfile.matchAll(
    new RegExp(`^ {2}'?${escaped}@(\\d+\\.\\d+\\.\\d+(?:-[^:'"\\s(]+)?)'?:`, 'gm'),
  );

  return [...new Set([...matches].map((match) => match[1]))];
}

const lockfile = read(LOCKFILE_PATH);
const manifest = JSON.parse(read(MANIFEST_PATH)) as Record<string, unknown>;
const npmrc = exists(NPMRC_PATH) ? read(NPMRC_PATH) : '';

describe('dependency vulnerability baseline', () => {
  it('resolves the lockfile it audits', () => {
    expect(lockfile).toMatch(/^lockfileVersion:/m);
    expect(resolvedVersions(lockfile, 'astro').length).toBeGreaterThan(0);
  });

  it.each(FINDINGS)(
    'keeps every $package instance at or above the patched $patched',
    ({ package: name, patched }) => {
      const versions = resolvedVersions(lockfile, name);

      expect(versions.length).toBeGreaterThan(0);
      versions.forEach((version) => {
        expect(
          compareVersions(version, patched),
          `${name}@${version} is still vulnerable, the fix starts at ${patched}`,
        ).toBeGreaterThanOrEqual(0);
      });
    },
  );

  it('leaves no critical or high finding in the production tree', () => {
    const stillHigh = FINDINGS.filter((finding) => finding.severity === 'high').filter(
      (finding) =>
        resolvedVersions(lockfile, finding.package).some(
          (version) => compareVersions(version, finding.patched) < 0,
        ),
    );

    expect(stillHigh.map((finding) => finding.package)).toEqual([]);
  });

  it('declares no overrides, resolutions or advisory suppression', () => {
    expect(manifest).not.toHaveProperty('pnpm');
    expect(manifest).not.toHaveProperty('overrides');
    expect(manifest).not.toHaveProperty('resolutions');
    expect(manifest).not.toHaveProperty('audit-level');

    const serialized = JSON.stringify(manifest);
    expect(serialized).not.toMatch(/"overrides"\s*:/);
    expect(serialized).not.toMatch(/audit[-_]level/i);
    expect(npmrc).not.toMatch(/audit\s*=\s*false/i);
    expect(npmrc).not.toMatch(/overrides/i);
    expect(npmrc).not.toMatch(/strict-ssl\s*=\s*false/i);
  });

  it('keeps the workspace install policy free of suppression flags', () => {
    const workspace = exists('pnpm-workspace.yaml') ? read('pnpm-workspace.yaml') : '';

    expect(workspace).not.toMatch(/audit/i);
    expect(workspace).not.toMatch(/overrides|resolutions/i);
  });
});

describe('security audit record', () => {
  it('ships an audit document', () => {
    expect(exists(AUDIT_PATH)).toBe(true);
  });

  const audit = exists(AUDIT_PATH) ? read(AUDIT_PATH) : '';

  it('records the baseline totals for both the full and the production audit', () => {
    expect(audit).toMatch(/pnpm audit/);
    expect(audit).toMatch(/--prod/);
    expect(audit).toContain('0 critical');
    expect(audit).toContain('15 high');
  });

  it('documents every advisory identifier in the baseline', () => {
    const advisories = [...new Set(FINDINGS.flatMap((finding) => finding.advisories))];

    expect(advisories.length).toBe(40);
    advisories.forEach((advisory) => {
      expect(audit, `${advisory} is missing from the audit record`).toContain(advisory);
    });
  });

  it.each(FINDINGS)('documents the $package finding and its decision', ({ package: name }) => {
    expect(audit).toContain(name);
  });

  it('states a decision and a severity for every recorded package', () => {
    const decisions = [...audit.matchAll(/\|\s*(?:Critical|High|Moderate|Low)\s*\|/g)];

    expect(decisions.length).toBeGreaterThanOrEqual(FINDINGS.length);
  });

  it('records the dependency path and the remediation or deferral for each finding', () => {
    expect(audit).toMatch(/dependency path/i);
    expect(audit).toMatch(/remediat/i);
    expect(audit).toMatch(/deferr|mitigat/i);
  });

  it('assesses the exposure of a static Cloudflare Pages build', () => {
    expect(audit).toMatch(/Cloudflare Pages/);
    expect(audit).toMatch(/static/i);
    expect(audit).toMatch(/build[- ]time|development[- ]only|does not ship/i);
  });

  it('explains that no override or suppression was used', () => {
    expect(audit).toMatch(/pnpm\.overrides/);
    expect(audit).toMatch(/no (?:advisory )?(?:override|suppression)/i);
  });

  it('names the reproduction command and the follow-up path', () => {
    expect(audit).toMatch(/pnpm audit/);
    expect(audit).toMatch(/follow[- ]up/i);
  });
});

describe('public content policy', () => {
  it('never mentions a prohibited brand in the audit record', () => {
    const audit = exists(AUDIT_PATH) ? read(AUDIT_PATH).toLowerCase() : '';

    expect(audit).not.toContain('mixxy');
  });
});
