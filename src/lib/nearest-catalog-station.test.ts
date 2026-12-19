import assert from 'node:assert/strict';
import test from 'node:test';
import { buildCatalogMemory } from '@/lib/catalog/build-memory';
import { nearestCatalogStationFromItems, formatNearestStationLine } from '@/lib/catalog/nearest-station';
import { allMountainPlacesFromFiles } from '@/lib/mountain-weather/places-from-files';

test('nearest weather station for Mount Marcy is in range', () => {
  const place = allMountainPlacesFromFiles().find((p) => p.id === 'mount-marcy');
  assert.ok(place);
  const items = buildCatalogMemory();
  const match = nearestCatalogStationFromItems(items, 'weather', place!.lat, place!.lng);
  assert.ok(match);
  assert.equal(match!.kind, 'weather');
  assert.ok(match!.miles <= 20);
});

test('nearest station returns null far from coverage', () => {
  const items = buildCatalogMemory();
  assert.equal(nearestCatalogStationFromItems(items, 'tide', 0, 0), null);
});

test('nearest river gauge near a known gauge coordinate', () => {
  const items = buildCatalogMemory();
  const match = nearestCatalogStationFromItems(items, 'river_gauge', 42.0144722222222, -74.2701944444444);
  assert.ok(match);
  assert.equal(match!.kind, 'river_gauge');
});

test('formatNearestStationLine includes miles', () => {
  const line = formatNearestStationLine({
    kind: 'weather',
    name: 'Test',
    href: '/weather/stations/TEST',
    miles: 3.2,
  });
  assert.match(line, /3\.2 mi/);
});