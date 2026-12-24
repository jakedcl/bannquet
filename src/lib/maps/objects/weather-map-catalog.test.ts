import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import test from 'node:test';
import { weatherMapObjectsFromConfig } from '@/lib/maps/objects/weather-map-catalog.server';
import { weatherPreviewPins } from '@/lib/maps/page-preview.server';

test('weather map place and station pins come from the catalog loaders, not git configs', () => {
  const catalog = readFileSync(resolve(import.meta.dirname, 'weather-map-catalog.server.ts'), 'utf8');
  const weather = readFileSync(resolve(import.meta.dirname, 'weather.ts'), 'utf8');
  assert.match(catalog, /allMountainPlaces/);
  assert.match(catalog, /stationDirectory/);
  assert.match(catalog, /loadStationLocationMap/);
  assert.equal(catalog.includes('loadCatalogItems'), false);
  assert.match(catalog, /loadChallengeListShortsByPlaceId/);
  assert.equal(weather.includes('loadPeaksGeoJson'), false);
  assert.equal(weather.includes('buildStationDirectoryFromConfigs'), false);
  assert.equal(weather.includes('stationLocationFromFiles'), false);
});

test('weather map catalog pins include Mount Marcy and keep station coordinates', async () => {
  const objects = await weatherMapObjectsFromConfig();
  const places = objects.filter((object) => object.type === 'weather-place');
  const stations = objects.filter((object) => object.type === 'weather-station');
  assert.equal(places.length, 89);
  assert.equal(stations.length, 367);
  const marcy = places.find((object) => object.id === 'mount-marcy');
  assert.ok(marcy);
  assert.equal(marcy?.name, 'Mount Marcy');
  assert.equal(marcy?.link, '/places/mount-marcy');
  assert.equal(marcy?.status, 'Summit');
  assert.deepEqual(marcy?.challengeLists, ['ADK 46']);
  assert.deepEqual(marcy?.geometry, { kind: 'point', lng: -73.9237, lat: 44.1128 });
  const located = stations.filter((object) => object.locationKind === 'point');
  assert.equal(located.length, 367);
  const preview = await weatherPreviewPins(44.1128, -73.9237);
  assert.ok(preview.some((pin) => pin.id === 'mount-marcy'));
});
