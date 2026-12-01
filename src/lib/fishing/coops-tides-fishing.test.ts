import assert from 'node:assert/strict';
import { test } from 'node:test';
import { loadCoopsTidesFishing } from './coops-tides-fishing';

test('coops loader returns empty outside the coastal Northeast', async () => {
  const body = await loadCoopsTidesFishing({ bbox: '-78.5,40.5,-77.8,41.0', zoom: 11 });
  assert.equal(body.features.length, 0);
});

const live = process.env.FISHING_LIVE_TEST === '1' || process.env.CI !== 'true';

test('coops loader returns tide stations in Sandy Hook bbox', { skip: !live }, async () => {
  const body = await loadCoopsTidesFishing({ bbox: '-74.20,39.90,-73.90,40.50', zoom: 9 });
  assert.ok(body.features.length >= 1);
  assert.ok(body.features.every((f) => f.properties?.kind === 'tide_station'));
  assert.ok(body.features.some((f) => f.properties?.objectId === '8531680'));
});

test('coops loader live enrichment stays under 250 KB at Sandy Hook z11', { skip: !live }, async () => {
  const body = await loadCoopsTidesFishing({ bbox: '-74.20,39.90,-73.90,40.50', zoom: 11 });
  const bytes = JSON.stringify(body).length;
  assert.ok(bytes < 250_000, `payload ${bytes} bytes`);
  assert.ok(body.features.length > 0);
  const sample = body.features.find((f) => f.properties?.objectId === '8531680');
  assert.ok(sample?.properties?.detail?.includes('tide') || sample?.properties?.detail?.includes('NOAA'));
});