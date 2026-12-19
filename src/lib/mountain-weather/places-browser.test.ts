import assert from 'node:assert/strict';
import test from 'node:test';
import { allMountainPlacesFromFiles } from '@/lib/mountain-weather/places-from-files';
import { filterPlaces, MAIN_PLACE_IDS, sortPlaces, windMph, type PlaceBrowseRow } from './places-browser';

function row(id: string, over: Partial<PlaceBrowseRow> = {}): PlaceBrowseRow {
  return {
    id, name: id, href: `/${id}`, state: 'ny', stateName: 'New York', sectionId: 'section', sectionTitle: 'Section',
    elevationFt: 1000, isBase: false, lat: 44, lng: -74, tempF: 30, wind: null, lists: [], peakHref: null, hasForecast: true, ...over,
  };
}

test('every main place id exists in places.json', () => {
  const ids = new Set(allMountainPlacesFromFiles().map((p) => p.id));
  for (const id of MAIN_PLACE_IDS) assert.ok(ids.has(id), id);
});

test('windMph takes the highest number, including gusts', () => {
  assert.equal(windMph('NW 20 G 35 mph'), 35);
  assert.equal(windMph(null), null);
  assert.equal(windMph('Calm'), null);
});

test('sort puts missing values last', () => {
  const rows = [row('a', { tempF: null }), row('b', { tempF: 10 }), row('c', { tempF: 20 })];
  assert.deepEqual(sortPlaces(rows, 'warmest').map((r) => r.id), ['c', 'b', 'a']);
});

test('browsing shows every row; a search or state narrows the list', () => {
  const rows = [row(MAIN_PLACE_IDS[0]), row('other'), row('base', { isBase: true, state: 'vt' })];
  assert.equal(filterPlaces(rows, { query: '', state: 'all' }).length, 3);
  assert.equal(filterPlaces(rows, { query: 'ba', state: 'all' }).length, 1);
  assert.equal(filterPlaces(rows, { query: '', state: 'ny' }).length, 2);
});

test('search finds a mountain by its list name', () => {
  const rows = [row('a', { lists: ['NH 48'] }), row('b')];
  assert.deepEqual(filterPlaces(rows, { query: 'nh 48', state: 'all' }).map((r) => r.id), ['a']);
});
