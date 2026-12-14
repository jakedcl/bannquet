import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';
import { mapLibreWorkerUrl } from './maplibre-worker-url';

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), '../../..');

test('worker url carries the library version for cache busting', () => {
  assert.equal(mapLibreWorkerUrl('6.20.0'), '/maplibre-gl-worker.mjs?v=6.20.0');
});

test('synced public worker matches installed maplibre-gl', () => {
  const installed = JSON.parse(
    readFileSync(join(repoRoot, 'node_modules/maplibre-gl/package.json'), 'utf8'),
  ) as { version: string };
  const worker = readFileSync(join(repoRoot, 'public/maplibre-gl-worker.mjs'), 'utf8');
  assert.match(worker, new RegExp(`v${installed.version.replace(/\./g, '\\.')}`));
});