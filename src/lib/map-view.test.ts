import assert from 'node:assert/strict';
import test from 'node:test';
import type { Map as MlMap } from 'maplibre-gl';
import { NORTHEAST_VIEW_BOUNDS, OPENFREEMAP_ATTRIBUTION, mapCreditLine, pointInUsgsBounds } from './map';
import { PLACE_DEEP_LINK_ZOOM, fitNortheastHomeView, jumpToMapView, mapViewFromRecord, mapViewFromSearchParams } from './map-view';

test('mapViewFromSearchParams ignores absent lng/lat query keys', () => {
  assert.equal(mapViewFromSearchParams(new URLSearchParams()), null);
  assert.equal(mapViewFromSearchParams(new URLSearchParams('lng=-73.9')), null);
  assert.equal(mapViewFromSearchParams(new URLSearchParams('lat=44.1')), null);
  assert.deepEqual(
    mapViewFromSearchParams(new URLSearchParams('lng=-73.9&lat=44.1')),
    { lng: -73.9, lat: 44.1, zoom: PLACE_DEEP_LINK_ZOOM },
  );
  assert.deepEqual(
    mapViewFromSearchParams(new URLSearchParams('lng=-73.9&lat=44.1&zoom=8')),
    { lng: -73.9, lat: 44.1, zoom: 8 },
  );
});

test('mapViewFromRecord reads Next.js searchParams and ignores swapped-looking values that are non-numeric', () => {
  assert.deepEqual(
    mapViewFromRecord({ lng: '-73.923784', lat: '44.112857', zoom: '11.5' }),
    { lng: -73.923784, lat: 44.112857, zoom: 11.5 },
  );
  assert.deepEqual(
    mapViewFromRecord({ lng: ['-74.1261469'], lat: ['40.5436508'] }),
    { lng: -74.1261469, lat: 40.5436508, zoom: PLACE_DEEP_LINK_ZOOM },
  );
  assert.equal(mapViewFromRecord({}), null);
});

test('jumpToMapView uses lng, then lat, so the pair is not swapped', () => {
  let center: [number, number] | null = null;
  let zoom: number | null = null;
  jumpToMapView(
    {
      jumpTo(opts: { center: [number, number]; zoom: number }) {
        center = opts.center;
        zoom = opts.zoom;
      },
    } as never,
    { lng: -73.923784, lat: 44.112857, zoom: 11.5 },
  );
  assert.deepEqual(center, [-73.923784, 44.112857]);
  assert.equal(zoom, 11.5);
});

test('place deep-link zoom is about 10 miles across a 390px phone at Northeast latitudes', () => {
  const metersPerPx = (156543.03392 * Math.cos((44 * Math.PI) / 180)) / 2 ** PLACE_DEEP_LINK_ZOOM;
  const milesAcross = (390 * metersPerPx) / 1609.344;
  assert.ok(milesAcross > 8 && milesAcross < 12, `got ${milesAcross.toFixed(2)} miles across`);
  assert.equal(PLACE_DEEP_LINK_ZOOM, 11.5);
});

test('mapViewFromSearchParams ignores non-numeric or non-finite values', () => {
  assert.equal(mapViewFromSearchParams(new URLSearchParams('lat=foo&lng=-71.30&zoom=11')), null);
  assert.equal(mapViewFromSearchParams(new URLSearchParams('lat=44.27&lng=bar&zoom=11')), null);
  assert.equal(mapViewFromSearchParams(new URLSearchParams('lat=44.27&lng=-71.30&zoom=nope')), null);
  assert.equal(mapViewFromSearchParams(new URLSearchParams('lat=44.27&lng=-71.30&zoom=Infinity')), null);
  assert.deepEqual(
    mapViewFromSearchParams(new URLSearchParams('lat=44.27&lng=-71.30&zoom=11')),
    { lng: -71.30, lat: 44.27, zoom: 11 },
  );
});

test('Northeast home bounds frame NY and New England without Michigan', () => {
  const [west, south, east, north] = NORTHEAST_VIEW_BOUNDS;
  assert.ok(west > -78 && west < -75, 'West edge should be near Hudson/PA, not Michigan');
  assert.ok(east > -71 && east < -69, 'East edge should be Maine or Cape Cod');
  assert.ok(south > 40 && south < 41, 'South edge should include NYC / NJ');
  assert.ok(north > 45 && north < 46.5, 'North edge should reach the Whites');
  assert.ok(west <= -74.5 && east >= -73, 'Adirondacks sit inside');
  assert.ok(south <= 44.1 && north >= 44.2);
});

test('pointInUsgsBounds distinguishes Scotland from the Adirondacks', () => {
  assert.equal(pointInUsgsBounds(-73.924, 44.112), true);
  assert.equal(pointInUsgsBounds(-4.2, 57.5), false);
});

test('map credit lists Esri imagery and OpenFreeMap fallback', () => {
  const us = { lng: -73.9, lat: 44.1 };
  const uk = { lng: -5, lat: 57.5 };
  assert.match(mapCreditLine('satellite', us), /Esri/);
  assert.match(mapCreditLine('satellite', us), /OpenFreeMap/);
  assert.match(mapCreditLine('satellite', uk), /Esri/);
  assert.match(mapCreditLine('satellite', uk), /OpenFreeMap/);
  assert.match(mapCreditLine('hybrid', uk), /Esri/);
  assert.match(mapCreditLine('hybrid', uk), /OpenFreeMap/);
  assert.match(mapCreditLine('fishing', us), /Topo \(U\.S\. quads\)/);
  assert.match(mapCreditLine('fishing', us), /Not for navigation/);
  assert.match(mapCreditLine('fishing', us), /NYSDEC/);
  assert.match(mapCreditLine('fishing', us), /VT ANR/);
  assert.match(mapCreditLine('fishing', us), /NH GRANIT/);
  assert.match(mapCreditLine('backcountry', us), /NYS DEC/);
  assert.match(mapCreditLine('backcountry', us), /NH GRANIT/);
  assert.match(mapCreditLine('backcountry', us), /VT ANR/);
  assert.match(mapCreditLine('backcountry', us), /MassGIS/);
  assert.match(mapCreditLine('backcountry', us), /Appalachian Trail/);
  assert.match(mapCreditLine('backcountry', us), /USDA Forest Service/);
  assert.match(mapCreditLine('backcountry', us), /PAD-US/);
  assert.match(mapCreditLine('backcountry', us), /Topo \(U\.S\. quads\)/);
});

test('fitNortheastHomeView passes padded bounds to the map', () => {
  let called = false;
  const map = {
    fitBounds(bounds: [[number, number], [number, number]], options?: { maxZoom?: number }) {
      called = true;
      return map;
      assert.equal(bounds[0][0], NORTHEAST_VIEW_BOUNDS[0]);
      assert.equal(bounds[1][1], NORTHEAST_VIEW_BOUNDS[3]);
      assert.equal(options?.maxZoom, 7);
    },
  };
  fitNortheastHomeView(map as Pick<MlMap, 'fitBounds'>);
  assert.equal(called, true);
});