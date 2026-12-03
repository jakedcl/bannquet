import assert from 'node:assert/strict';
import { test } from 'node:test';
import { loadUsgsExtraFishing } from './usgs-extra-fishing';

test('extra USGS loader live Catskills bbox stays small and skips curated sites', async () => {
  const body = await loadUsgsExtraFishing({ bbox: '-75.05,41.85,-74.00,42.25', zoom: 11 });
  const bytes = JSON.stringify(body).length;
  assert.ok(bytes < 250_000, `payload ${bytes} bytes`);
  for (const feature of body.features) {
    assert.equal(feature.properties?.kind, 'usgs_flow');
    assert.ok(feature.properties?.detail);
    assert.ok(feature.properties?.sourceNote);
  }
});