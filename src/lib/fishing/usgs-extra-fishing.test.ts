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
