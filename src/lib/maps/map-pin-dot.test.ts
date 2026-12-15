import assert from 'node:assert/strict';
import test from 'node:test';
import { validateStyleMin, type StyleSpecification } from '@maplibre/maplibre-gl-style-spec';
import { MAP_PIN_DOT_SIZE_AT_FULL_ZOOM } from './map-pin-style';
import {
  mapPinDotCirclePaint,
  mapPinDotHitPaint,
  mapPinDotRadius,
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
        paint: mapPinDotCirclePaint(),
      },
      {
        id: 'group-pin-dot',
        type: 'circle',
        source: 'pins',
        paint: mapPinDotCirclePaint(),
      },
    ],
  };
}

test('pin dot paint expressions pass MapLibre style validation', () => {
  const errors = validateStyleMin(pinLayersStyle());
  assert.deepEqual(errors, [], errors.map((e) => e.message).join('; '));
});

test('pin dot radius uses shared full-zoom size constant', () => {
  const radius = mapPinDotRadius();
  assert.equal(radius[0], 'interpolate');
  const atZoom9 = radius[6] as number;
  assert.equal(atZoom9, MAP_PIN_DOT_SIZE_AT_FULL_ZOOM);
});