import assert from 'node:assert/strict';
import test from 'node:test';
import {
  peaksMapFeatureCount,
  waterStationsMapFeatureCount,
} from '@/lib/maps/static-map-features';

test('committed map GeoJSON files have features', () => {
  assert.ok(peaksMapFeatureCount() >= 80);
  assert.ok(peaksMapFeatureCount() <= 100);
  assert.ok(waterStationsMapFeatureCount() >= 40);
});