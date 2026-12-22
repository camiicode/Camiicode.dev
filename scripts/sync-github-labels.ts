import { spawnSync } from 'node:child_process';

const result = spawnSync(process.execPath, ['scripts/sync-github-labels.mjs', ...process.argv.slice(2)], {
  stdio: 'inherit',
  cwd: process.cwd(),
});

process.exit(result.status ?? 0);
