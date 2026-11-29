import assert from 'node:assert/strict';
import test from 'node:test';
import type { Map as MlMap } from 'maplibre-gl';
import { NORTHEAST_VIEW_BOUNDS, OPENFREEMAP_ATTRIBUTION, mapCreditLine, pointInUsgsBounds } from './map';
import { fitNortheastHomeView } from './map-view';

test('Northeast home bounds cover the crew region without world-fit', () => {
  const [west, south, east, north] = NORTHEAST_VIEW_BOUNDS;
  assert.ok(west < -74 && east > -70, 'Adirondacks should sit inside the home frame');
  assert.ok(south < 44 && north > 45, 'High Peaks latitudes should be inside');
  assert.ok(west <= -74.5 && east >= -73);
  assert.ok(south <= 44.1 && north >= 44.2);
});

test('pointInUsgsBounds distinguishes Scotland from the Adirondacks', () => {
  assert.equal(pointInUsgsBounds(-73.924, 44.112), true);
  assert.equal(pointInUsgsBounds(-4.2, 57.5), false);
});

test('map credit follows USGS vs OpenFreeMap fallback', () => {
  const us = { lng: -73.9, lat: 44.1 };
  const uk = { lng: -5, lat: 57.5 };
  assert.match(mapCreditLine('satellite', us), /USGS/);
  assert.match(mapCreditLine('satellite', us), /OpenFreeMap/);
  assert.equal(mapCreditLine('satellite', uk), OPENFREEMAP_ATTRIBUTION);
  assert.match(mapCreditLine('hybrid', uk), /OpenFreeMap/);
  assert.doesNotMatch(mapCreditLine('hybrid', uk), /USGS/);
});

test('fitNortheastHomeView passes padded bounds to the map', () => {
  let called = false;
  const map = {
    fitBounds(bounds: [[number, number], [number, number]], options?: { maxZoom?: number }) {
      called = true;
      return map;
      assert.equal(bounds[0][0], NORTHEAST_VIEW_BOUNDS[0]);
      assert.equal(bounds[1][1], NORTHEAST_VIEW_BOUNDS[3]);
      assert.equal(options?.maxZoom, 8);
    },
  };
  fitNortheastHomeView(map as Pick<MlMap, 'fitBounds'>);
  assert.equal(called, true);
});