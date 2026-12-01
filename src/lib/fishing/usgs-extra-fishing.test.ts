import assert from 'node:assert/strict';
import { test } from 'node:test';
import { loadUsgsExtraFishing } from './usgs-extra-fishing';

test('extra USGS loader skips below zoom 10', async () => {
  const body = await loadUsgsExtraFishing({ bbox: '-75.05,41.85,-74.00,42.25', zoom: 9 });
  assert.equal(body.features.length, 0);
});

test('extra USGS loader returns empty far from the Northeast', async () => {
  const body = await loadUsgsExtraFishing({ bbox: '-95,40,-94,41', zoom: 11 });
  assert.equal(body.features.length, 0);
});

const live = process.env.FISHING_LIVE_TEST === '1' || process.env.CI !== 'true';

test('extra USGS loader live Catskills bbox stays small and skips curated sites', { skip: !live }, async () => {
  const body = await loadUsgsExtraFishing({ bbox: '-75.05,41.85,-74.00,42.25', zoom: 11 });
  const bytes = JSON.stringify(body).length;
  assert.ok(bytes < 250_000, `payload ${bytes} bytes`);
  for (const feature of body.features) {
    assert.equal(feature.properties?.kind, 'usgs_flow');
    assert.ok(feature.properties?.detail);
    assert.ok(feature.properties?.sourceNote);
  }
});