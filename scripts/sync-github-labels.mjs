import { execFileSync } from 'node:child_process';
import { readFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, '..');
const MANIFEST_PATH = join(ROOT, 'scripts', 'github-labels.json');

const args = process.argv.slice(2);
const dryRun = args.includes('--dry-run');
const apply = args.includes('--apply');

const HEX = /^#[0-9a-fA-F]{6}$/;

function loadManifest() {
  if (!existsSync(MANIFEST_PATH)) {
    throw new Error(`Manifest not found: ${MANIFEST_PATH}`);
  }
  const raw = JSON.parse(readFileSync(MANIFEST_PATH, 'utf8'));
  const labels = Array.isArray(raw) ? raw : raw.labels;
  if (!Array.isArray(labels)) {
    throw new Error('Manifest must contain a "labels" array.');
  }
  return { raw, labels };
}

function validate(labels) {
  const errors = [];
  const names = labels.map((label) => label.name);

  if (new Set(names).size !== names.length) {
    errors.push('Duplicate label names found.');
  }

  for (const label of labels) {
    if (typeof label.name !== 'string' || label.name !== label.name.toLowerCase()) {
      errors.push(`Label name is not lowercase: ${label.name}`);
    }
    if (typeof label.color !== 'string' || !HEX.test(label.color)) {
      errors.push(`Invalid hex color for ${label.name}: ${label.color}`);
    }
    if (typeof label.category !== 'string') {
      errors.push(`Missing category for ${label.name}`);
    }
  }

  const categories = new Set(labels.map((label) => label.category));
  for (const required of ['type', 'area', 'priority', 'status', 'release']) {
    if (!categories.has(required)) {
      errors.push(`Missing category: ${required}`);
    }
  }

  return errors;
}

function ghAvailable() {
  try {
    execFileSync('gh', ['--version'], { stdio: 'ignore' });
    return true;
  } catch {
    return false;
  }
}

function main() {
  const { labels } = loadManifest();
  const errors = validate(labels);

  if (errors.length) {
    console.error('Validation failed:');
    for (const error of errors) console.error(` - ${error}`);
    process.exit(1);
  }

  console.log(`Manifest valid: ${labels.length} labels across ${new Set(labels.map((l) => l.category)).size} categories.`);

  if (ghAvailable()) {
    try {
      const output = execFileSync('gh', ['label', 'list', '--json', 'name'], {
        cwd: ROOT,
        encoding: 'utf8',
      });
      const remote = JSON.parse(output).map((entry) => entry.name);
      const remoteSet = new Set(remote);
      const missing = labels.map((label) => label.name).filter((name) => !remoteSet.has(name));
      console.log(`Remote labels: ${remote.length}. Missing from remote: ${missing.length}.`);
      if (missing.length) {
        console.log(`Missing: ${missing.join(', ')}`);
      }
    } catch (error) {
      console.warn('Could not query remote labels:', error.message);
    }
  } else {
    console.log('gh CLI not available; skipping remote comparison.');
  }

  if (dryRun || !apply) {
    console.log('Dry run: no changes applied.');
    return;
  }

  // Apply mode: create or edit each label.
  for (const label of labels) {
    try {
      execFileSync(
        'gh',
        ['label', 'create', label.name, '--color', label.color.replace('#', ''), '--description', label.description],
        { cwd: ROOT, stdio: 'ignore' },
      );
      console.log(`Created ${label.name}`);
    } catch {
      try {
        execFileSync(
          'gh',
          ['label', 'edit', label.name, '--color', label.color.replace('#', ''), '--description', label.description],
          { cwd: ROOT, stdio: 'ignore' },
        );
        console.log(`Updated ${label.name}`);
      } catch (error) {
        console.warn(`Failed to apply ${label.name}: ${error.message}`);
      }
    }
  }
}

try {
  main();
} catch (error) {
  console.error(error.message);
  process.exit(1);
}
