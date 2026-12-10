// Runs the unit tests (no network). `--live` runs only the *.live.test.ts files, which call real servers.
import { spawnSync } from 'node:child_process';
import { readdirSync } from 'node:fs';
import { join } from 'node:path';

const live = process.argv.includes('--live');

function walk(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return entry.name === 'node_modules' ? [] : walk(path);
    return entry.name.endsWith('.test.ts') ? [path] : [];
  });
}

const files = ['src', 'scripts']
  .flatMap(walk)
  .filter((file) => file.endsWith('.live.test.ts') === live)
  .sort();

if (files.length === 0) {
  console.log('No test files found.');
  process.exit(0);
}
const result = spawnSync('npx', ['tsx', '--test', ...files], { stdio: 'inherit' });
process.exit(result.status ?? 1);
