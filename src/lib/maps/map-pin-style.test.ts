import assert from 'node:assert/strict';
import test from 'node:test';
import { validateStyleMin, type StyleSpecification } from '@maplibre/maplibre-gl-style-spec';
import {
  mapPinCircleLayout,
  mapPinCirclePaint,
  mapPinCircleRadius,
  mapPinHitCirclePaint,
  mapPinSortKey,
} from './map-pin-style';

test('shared pin paint passes MapLibre style validation', () => {
  const style: StyleSpecification = {
    version: 8,
    sources: {
      pts: { type: 'geojson', data: { type: 'FeatureCollection', features: [] } },
    },
    layers: [
      {
        id: 'hit',
        type: 'circle',
        source: 'pts',
        paint: mapPinHitCirclePaint(),
      },
      {
        id: 'dot',
        type: 'circle',
        source: 'pts',
        layout: mapPinCircleLayout(),
        paint: mapPinCirclePaint({ color: '#cc0000', sizeAtFullZoom: 5 }),
      },
    ],
  };
  const errors = validateStyleMin(style);
  assert.deepEqual(errors, [], errors.map((e) => e.message).join('; '));
});

test('sort key reads feature property', () => {
  const key = mapPinSortKey('priority', 1);
  assert.equal(key[0], 'coalesce');
  assert.deepEqual(key[1], ['get', 'priority']);
  assert.equal(key[2], 1);
});

test('radius uses zoom interpolate from 4', () => {
  const r = mapPinCircleRadius(6);
  assert.equal(r[0], 'interpolate');
  assert.deepEqual(r[2], ['zoom']);
  assert.equal(r[3], 4);
});