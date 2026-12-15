import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), '../../..');

test('tile parking loaders use uncached PFR fetch (not unstable_cache)', () => {
  const fishingTiles = readFileSync(
    join(repoRoot, 'src/lib/fishing/load-fishing-parking-for-fishing-tiles.ts'),
    'utf8',
  );
  const backcountryTiles = readFileSync(
    join(repoRoot, 'src/lib/backcountry/merge-fishing-parking-tiles.ts'),
    'utf8',
  );
  for (const src of [fishingTiles, backcountryTiles]) {
    assert.match(src, /loadParkingAreasForTiles/);
    assert.doesNotMatch(src, /\bloadParkingAreas\b/);
    assert.doesNotMatch(src, /PFR parking did not load/);
  }
  const pfrSrc = readFileSync(join(repoRoot, 'src/lib/fishing/pfr.ts'), 'utf8');
  assert.match(pfrSrc, /loadParkingAreasForTiles[\s\S]*return fetchParking\(\)/);
});

test('fishing region tile fetch does not swallow loader errors', () => {
  const src = readFileSync(join(repoRoot, 'src/lib/fishing/fetch-fishing-region-for-tiles.ts'), 'utf8');
  assert.doesNotMatch(src, /fishing tile fetch failed[\s\S]*console\.warn/);
  assert.doesNotMatch(src, /return null/);
});