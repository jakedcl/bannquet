import assert from 'node:assert/strict';
import test from 'node:test';
import { validateStyleMin, type StyleSpecification } from '@maplibre/maplibre-gl-style-spec';
import {
  mapPinDotCirclePaint,
  mapPinDotHitPaint,
  mapPinDotRadiusActive,
} from './map-pin-dot';

function pinLayersStyle(): StyleSpecification {
  return {
    version: 8,
    sources: {
      pins: { type: 'geojson', data: { type: 'FeatureCollection', features: [] } },
    },
    layers: [
      {
        id: 'explore-pin-hit',
        type: 'circle',
        source: 'pins',
        paint: mapPinDotHitPaint(),
      },
      {
        id: 'explore-pin-dot',
        type: 'circle',
        source: 'pins',
        paint: mapPinDotCirclePaint(true),
      },
      {
        id: 'group-pin-dot',
        type: 'circle',
        source: 'pins',
        paint: mapPinDotCirclePaint(false),
      },
    ],
  };
}

test('pin dot paint expressions pass MapLibre style validation', () => {
  const errors = validateStyleMin(pinLayersStyle());
  assert.deepEqual(errors, [], errors.map((e) => e.message).join('; '));
});

test('active pin radius uses top-level zoom interpolate', () => {
  const radius = mapPinDotRadiusActive();
  assert.equal(radius[0], 'interpolate');
  assert.equal((radius[4] as unknown[])[0], 'case');
});