import assert from 'node:assert/strict';
import test from 'node:test';
import { bboxesIntersect, featuresInBbox } from './geojson-bbox';

test('featuresInBbox keeps points inside the query cell', () => {
  const bbox: [number, number, number, number] = [-74, 44, -73, 45];
  const features: GeoJSON.Feature[] = [
    { type: 'Feature', geometry: { type: 'Point', coordinates: [-73.5, 44.2] }, properties: {} },
    { type: 'Feature', geometry: { type: 'Point', coordinates: [-72.5, 44.2] }, properties: {} },
  ];
  assert.equal(featuresInBbox(features, bbox).length, 1);
});

test('bboxesIntersect detects overlap', () => {
  assert.ok(bboxesIntersect([-74, 44, -73, 45], [-73.5, 43, -72, 46]));
  assert.ok(!bboxesIntersect([-74, 44, -73, 45], [-71, 43, -70, 44]));
});