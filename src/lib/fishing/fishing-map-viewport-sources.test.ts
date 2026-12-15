import assert from 'node:assert/strict';
import test from 'node:test';
import { fishingMapViewportSourcesForBbox } from '@/lib/fishing/fishing-map-viewport-sources';

test('fishing map viewport skips tide and harbor loaders (static water-stations file)', () => {
  const bbox = '-74.20,39.90,-73.90,40.50';
  const sources = fishingMapViewportSourcesForBbox(bbox);
  assert.ok(sources.includes('ny-dec'));
  assert.ok(!sources.includes('coops'));
  assert.ok(!sources.includes('coops-harbor'));
});