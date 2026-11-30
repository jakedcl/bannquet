import assert from 'node:assert/strict';
import test from 'node:test';
import { validateStyleMin, type StyleSpecification } from '@maplibre/maplibre-gl-style-spec';
import {
  exploreRouteCasingWidth,
  exploreRouteHitWidth,
  exploreRouteLineWidth,
  groupMapRouteLineWidth,
} from './map-route-line-width';

function exploreRouteStyle(): StyleSpecification {
  return {
    version: 8,
    sources: {
      routes: { type: 'geojson', data: { type: 'FeatureCollection', features: [] } },
    },
    layers: [
      {
        id: 'explore-route-casing',
        type: 'line',
        source: 'routes',
        paint: { 'line-color': '#1a1714', 'line-opacity': 0.92, 'line-width': exploreRouteCasingWidth() },
      },
      {
        id: 'explore-route-hit',
        type: 'line',
        source: 'routes',
        paint: { 'line-color': '#000', 'line-opacity': 0, 'line-width': exploreRouteHitWidth() },
      },
      {
        id: 'explore-route-line',
        type: 'line',
        source: 'routes',
        paint: { 'line-color': '#c0392b', 'line-width': exploreRouteLineWidth() },
      },
      {
        id: 'route-casing',
        type: 'line',
        source: 'routes',
        paint: {
          'line-color': '#1a1714',
          'line-opacity': 0.92,
          'line-width': exploreRouteCasingWidth(),
        },
      },
      {
        id: 'routes',
        type: 'line',
        source: 'routes',
        paint: { 'line-color': '#c0392b', 'line-width': groupMapRouteLineWidth() },
      },
    ],
  };
}

test('route paint expressions pass MapLibre style validation', () => {
  const errors = validateStyleMin(exploreRouteStyle());
  assert.deepEqual(errors, [], errors.map((e) => e.message).join('; '));
});

test('route line widths use top-level zoom interpolate', () => {
  const line = exploreRouteLineWidth();
  assert.equal(line[0], 'interpolate');
  assert.equal(line[3], 5);
  const stopAtZ5 = line[4] as unknown[];
  assert.equal(stopAtZ5[0], 'case');
  assert.equal(stopAtZ5[3], 1.5);
  assert.equal(groupMapRouteLineWidth()[0], 'interpolate');
  assert.equal(groupMapRouteLineWidth()[4], 1.5);
});

test('casing is wider than the line at each zoom stop', () => {
  const casing = exploreRouteCasingWidth();
  const line = exploreRouteLineWidth();
  for (let i = 3; i < casing.length; i += 2) {
    const casingStop = casing[i + 1] as unknown[];
    const lineStop = line[i + 1] as unknown[];
    const casingW = casingStop[casingStop.length - 1] as number;
    const lineW = lineStop[lineStop.length - 1] as number;
    assert.ok(casingW > lineW, `stop ${casing[i]}: casing ${casingW} > line ${lineW}`);
  }
});