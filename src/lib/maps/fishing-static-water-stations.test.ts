import assert from 'node:assert/strict';
import test from 'node:test';
import {
  fishingStaticWaterStationFeatures,
  fishingStaticWaterStationKindCounts,
} from '@/lib/maps/fishing-static-water-stations';

test('static water stations include tide and harbor pins without live detail', () => {
  const features = fishingStaticWaterStationFeatures();
  assert.ok(features.length >= 30);
  const tide = features.filter((row) => row.properties.kind === 'tide_station');
  const harborMet = features.filter((row) => row.properties.kind === 'harbor_met');
  assert.ok(tide.length >= 10);
  assert.ok(harborMet.length >= 2);
  for (const feature of features) {
    assert.equal(feature.properties.detail, '');
    assert.ok(feature.properties.objectId);
  }
  const counts = fishingStaticWaterStationKindCounts();
  assert.equal(counts.tide_station, tide.length);
});