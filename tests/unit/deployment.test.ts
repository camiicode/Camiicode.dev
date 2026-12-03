import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

const ROOT = process.cwd();
const WORKFLOW_PATH = '.github/workflows/ci.yml';
const GUIDE_PATH = 'docs/DEPLOYMENT.md';

const read = (path: string): string => readFileSync(join(ROOT, path), 'utf8');
const exists = (path: string): boolean => existsSync(join(ROOT, path));

/** Returns the lines of a top-level YAML block, stopping at the next top-level key. */
function topLevelBlock(source: string, key: string): string {
  const lines = source.split(/\r?\n/);
  const start = lines.findIndex((line) => line.trimEnd() === `${key}:`);

  if (start === -1) return '';

  const body: string[] = [];

  for (const line of lines.slice(start + 1)) {
    if (line.trim() !== '' && !/^\s/.test(line)) break;
    body.push(line);
  }

  return body.join('\n');
}

/** Returns the lines of a nested YAML block, stopping at the next sibling key. */
function nestedBlock(source: string, key: string): string {
  const lines = source.split(/\r?\n/);
  const start = lines.findIndex((line) => line.trim() === `${key}:`);

  if (start === -1) return '';

  const indent = (lines[start].match(/^\s*/) ?? [''])[0].length;
  const body: string[] = [];

  for (const line of lines.slice(start + 1)) {
    if (line.trim() === '') {
      body.push(line);
      continue;
    }

    if ((line.match(/^\s*/) ?? [''])[0].length <= indent) break;

    body.push(line);
  }

  return body.join('\n');
}

/** Reads the branch filter of a single `on:` event, supporting flow and block style. */
function branchesOf(triggers: string, event: string): string[] {
  const eventBlock = nestedBlock(triggers, event);
  const flow = eventBlock.match(/branches:\s*\[([^\]]*)\]/);

  if (flow) {
    return flow[1]
      .split(',')
      .map((value) => value.trim().replace(/['"]/g, ''))
      .filter(Boolean);
  }

  const section = eventBlock.slice(eventBlock.indexOf('branches:'));

  return [...section.matchAll(/^[ \t]*-[ \t]*['"]?([\w/-]+)['"]?[ \t]*$/gm)].map(
    (match) => match[1],
  );
}

const workflow = exists(WORKFLOW_PATH) ? read(WORKFLOW_PATH) : '';

// AGENTS.md §5D and ROADMAP.md §5 (milestone-0.1.6): this is the ordered gate.
const GATE = ['pnpm astro check', 'pnpm test:unit', 'pnpm test:e2e', 'pnpm build'];

describe('GitHub Actions quality gate', () => {
  it('ships a CI workflow', () => {
    expect(exists(WORKFLOW_PATH)).toBe(true);
  });

  it('runs on a hosted Ubuntu runner', () => {
    expect(workflow).toMatch(/^name:\s*\S+/m);
    expect(workflow).toMatch(/runs-on:\s*ubuntu-/);
  });

  it('triggers on pull requests and pushes to DEV and master', () => {
    const triggers = topLevelBlock(workflow, 'on');

    expect(branchesOf(triggers, 'pull_request')).toEqual(
      expect.arrayContaining(['DEV', 'master']),
    );
    expect(branchesOf(triggers, 'push')).toEqual(expect.arrayContaining(['DEV', 'master']));
  });

  it.each(GATE)('runs %j as its own step', (command) => {
    expect(workflow).toMatch(new RegExp(`run:[ \\t]*${command.replace(/ /g, '[ \\t]+')}\\s*$`, 'm'));
  });

  it('runs the gate in the required order', () => {
    const positions = GATE.map((command) => workflow.indexOf(`run: ${command}`));

    expect(positions.every((position) => position >= 0)).toBe(true);
    expect([...positions].sort((first, second) => first - second)).toEqual(positions);
  });

  it('only calls scripts that package.json actually defines', () => {
    const manifest = JSON.parse(read('package.json')) as { scripts: Record<string, string> };

    ['astro', 'build', 'test:unit', 'test:e2e'].forEach((script) => {
      expect(manifest.scripts[script]).toBeTypeOf('string');
    });
  });

  it('sets up pnpm and Node.js with dependency caching', () => {
    expect(workflow).toMatch(/pnpm\/action-setup/);
    expect(workflow).toMatch(/actions\/setup-node/);
    expect(workflow).toMatch(/cache:\s*['"]?pnpm['"]?/);
    expect(workflow).toMatch(/node-version:\s*['"]?22(\.x)?['"]?/);
  });

  it('installs dependencies from the lockfile without rewriting it', () => {
    expect(workflow).toMatch(/pnpm install[^\n]*--frozen-lockfile/);
  });

  it('installs the Playwright browser the suite needs', () => {
    expect(workflow).toMatch(/playwright install[^\n]*chromium/);
  });

  it('uploads the Playwright report when the gate fails', () => {
    expect(workflow).toMatch(/actions\/upload-artifact/);
    expect(workflow).toMatch(/if:\s*failure\(\)/);
    expect(workflow).toMatch(/path:.*playwright-report/);
  });

  it('never bypasses the gate', () => {
    expect(workflow).not.toMatch(/continue-on-error/);
    expect(workflow).not.toMatch(/\|\|\s*true/);
    expect(workflow).not.toMatch(/--passWithNoTests/);
    expect(workflow).not.toMatch(/set\s+\+e/);
  });

  it('holds no credentials, account identifiers or Cloudflare API calls', () => {
    expect(workflow).not.toMatch(/CLOUDFLARE_/i);
    expect(workflow).not.toMatch(/account[_-]?id/i);
    expect(workflow).not.toMatch(/api\.cloudflare\.com/i);
    expect(workflow).not.toMatch(/secrets\./);
    expect(workflow).not.toMatch(/ghp_|gho_|sk-|BEGIN [A-Z ]*PRIVATE KEY/);
  });
});

describe('Astro production configuration', () => {
  const config = read('astro.config.mjs');

  it('declares the production site Cloudflare Pages serves', () => {
    expect(config).toContain("site: 'https://camiicode.dev'");
  });

  it('stays a static build the Pages output directory can hold', () => {
    expect(config).not.toMatch(/output:\s*['"]server['"]/);
    expect(config).not.toMatch(/\badapter:/);
  });

  it('contains no secrets', () => {
    expect(config).not.toMatch(/api[_-]?key|token|secret/i);
  });
});

describe('.gitignore', () => {
  const lines = read('.gitignore')
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  const ignores = (entry: string): boolean =>
    lines.includes(entry) || lines.includes(`${entry}/`);

  it.each(['dist', '.astro', 'playwright-report', 'test-results', '.audit'])(
    'ignores the %s artifact',
    (entry) => {
      expect(ignores(entry)).toBe(true);
    },
  );

  it('ignores every local environment file', () => {
    expect(lines).toContain('.env');
    expect(lines.some((line) => line === '.env.*' || line === '.env*')).toBe(true);
  });
});

describe('deployment documentation', () => {
  const guide = exists(GUIDE_PATH) ? read(GUIDE_PATH) : '';

  it('ships a deployment guide', () => {
    expect(exists(GUIDE_PATH)).toBe(true);
  });

  it('documents the Cloudflare Pages Git integration', () => {
    expect(guide).toMatch(/Cloudflare Pages/i);
    expect(guide).toMatch(/pnpm build/);
    expect(guide).toMatch(/\bdist\b/);
    expect(guide).toMatch(/Git integration/i);
  });

  it('maps master to production and DEV to preview deployments', () => {
    expect(guide).toMatch(/`?master`?[^\n]*\bproduction\b/i);
    expect(guide).toMatch(/`?DEV`?[^\n]*preview/i);
    expect(guide).toContain('https://camiicode.dev');
  });

  it('documents how environment variables are configured', () => {
    expect(guide).toMatch(/environment variable/i);
    expect(guide).toMatch(/dashboard|Cloudflare Pages settings/i);
    expect(guide).toMatch(/\.env/);
  });

  it('documents the rollback procedures for both paths', () => {
    expect(guide).toMatch(/rollback/i);
    expect(guide).toMatch(/git revert/);
    expect(guide).toMatch(/deployments? (tab|page|list)/i);
  });

  it('documents build and cache troubleshooting', () => {
    expect(guide).toMatch(/troubleshoot/i);
    expect(guide).toMatch(/cache/i);
  });

  it('never mentions a prohibited brand', () => {
    expect(guide.toLowerCase()).not.toContain('mixxy');
  });
});
