import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

test('public maplibre worker matches node_modules', () => {
  const installed = JSON.parse(
    readFileSync(join(root, 'node_modules/maplibre-gl/package.json'), 'utf8'),
  );
  const fromDist = readFileSync(
    join(root, 'node_modules/maplibre-gl/dist/maplibre-gl-worker.mjs'),
    'utf8',
  );
  const inPublic = readFileSync(join(root, 'public/maplibre-gl-worker.mjs'), 'utf8');
  assert.equal(inPublic, fromDist);
  assert.match(inPublic, new RegExp(`v${installed.version.replace(/\./g, '\\.')}`));
});