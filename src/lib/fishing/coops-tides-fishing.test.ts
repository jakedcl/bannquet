import assert from 'node:assert/strict';
import { test } from 'node:test';
import { loadCoopsTidesFishing } from './coops-tides-fishing';

test('coops loader returns empty outside the coastal Northeast', async () => {
  const body = await loadCoopsTidesFishing({ bbox: '-78.5,40.5,-77.8,41.0', zoom: 11 });
  assert.equal(body.features.length, 0);
});
