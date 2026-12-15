import assert from 'node:assert/strict';
import test from 'node:test';
import {
  peaksMapFeatureCount,
  waterStationsMapFeatureCount,
} from '@/lib/maps/static-map-features';

test('committed map GeoJSON files have features', () => {
  assert.ok(peaksMapFeatureCount() >= 190);
  assert.ok(waterStationsMapFeatureCount() >= 40);
});