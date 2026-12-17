import assert from 'node:assert/strict';
import test from 'node:test';
import { allMountainPlaces } from '@/lib/mountain-weather/places';
import { nearestCatalogStation, formatNearestStationLine } from '@/lib/nearest-catalog-station';

test('Mount Washington gets a weather station within 20 mi', () => {
  const place = allMountainPlaces().find((p) => p.id === 'mount-washington');
  assert.ok(place);
  const match = nearestCatalogStation('weather', place.lat, place.lng);
  assert.ok(match);
  assert.equal(match.kind, 'weather');
  assert.ok(match.miles <= 20);
  assert.match(match.href, /^\/weather\/stations\//);
  assert.match(formatNearestStationLine(match), /^Nearest weather station:/);
});

test('a point in the ocean past 15 mi gets no tide station', () => {
  assert.equal(nearestCatalogStation('tide', 0, 0), null);
});

test('Esopus gauge site is the nearest river gauge to itself', () => {
  const match = nearestCatalogStation('river_gauge', 42.0144722222222, -74.2701944444444);
  assert.ok(match);
  assert.equal(match.href, '/fishing/01362500');
  assert.ok(match.miles < 1);
});