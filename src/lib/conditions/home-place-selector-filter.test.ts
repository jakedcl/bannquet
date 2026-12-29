import assert from 'node:assert/strict';
import test from 'node:test';
import aliasConfig from '../../../config/mountain-weather/place-aliases.json';
import {
  PICKER_POPULAR_LIMIT,
  pickerPlaceId,
  searchPickerPlaces,
  suggestPickerPlaces,
  type PickerKindFilter,
} from '@/lib/conditions/home-place-selector-filter';
import { MAIN_PLACE_IDS } from '@/lib/mountain-weather/places-browser';
import { buildPlaceHeroSelectorRows } from '@/lib/places/place-hero-selector-rows';

const places = buildPlaceHeroSelectorRows();
const find = (query: string, kind: PickerKindFilter = 'all') =>
  searchPickerPlaces(places, { query, kind }).map((match) => pickerPlaceId(match.row));
const suggest = (over: Partial<Parameters<typeof suggestPickerPlaces>[1]> = {}) =>
  suggestPickerPlaces(places, { kind: 'all', pinned: [], recent: [], currentId: 'algonquin-peak', ...over });

test('a first visit suggests the best-known mountains, then summits near the open one', () => {
  const [popular, nearby, ...rest] = suggest();
  assert.equal(rest.length, 0);
  assert.equal(popular.id, 'popular');
  assert.deepEqual(popular.rows.map(pickerPlaceId), MAIN_PLACE_IDS.slice(0, PICKER_POPULAR_LIMIT));
  assert.equal(nearby.title, 'Near Algonquin Peak');
  assert.equal(pickerPlaceId(nearby.rows[0]), 'mount-colden');
  assert.ok(nearby.rows.every((row) => row.kind === 'mountain' && !row.isBase));
});

test('suggestions never repeat a place or list the open one, and popular stays full', () => {
  const sections = suggest({
    currentId: 'mount-washington',
    pinned: ['mount-marcy', 'gone-from-the-list'],
    recent: ['mount-marcy', 'mount-washington', 'katahdin', 'fw-01420500'],
  });
  const ids = sections.flatMap((section) => section.rows.map(pickerPlaceId));
  assert.equal(new Set(ids).size, ids.length);
  assert.ok(!ids.includes('mount-washington'));
  assert.deepEqual(sections[0].rows.map(pickerPlaceId), ['mount-marcy']);
  assert.deepEqual(sections[1].rows.map(pickerPlaceId), ['katahdin', 'fw-01420500']);
  assert.equal(sections[2].rows.length, PICKER_POPULAR_LIMIT);
});

test('a kind chip lists every place of that kind by region', () => {
  const sections = suggest({ kind: 'mountain', pinned: ['mount-marcy'] });
  assert.equal(sections[0].title, 'Adirondacks');
  assert.equal(
    sections.flatMap((section) => section.rows).length,
    places.filter((row) => row.kind === 'mountain').length,
  );
});

test('the name typed the way people type it comes first', () => {
  const cases: Array<[string, string]> = [
    ['wash', 'mount-washington'],
    ['mt washington', 'mount-washington'],
    ['Mt. Marcy', 'mount-marcy'],
    ['washington mountain', 'mount-washington'],
    ['camels', 'camels-hump'],
    ["camel's hump", 'camels-hump'],
    ['pokeomoonshine', 'poke-o-moonshine'],
    ['white', 'whiteface-mountain'],
    ['lafayette nh', 'mount-lafayette'],
    ['w', 'mount-washington'],
    ['m', 'mount-marcy'],
    ['mo', 'mount-monadnock'],
    ['stowe', 'stowe-town'],
    ['ausable', 'fw-04275500'],
  ];
  for (const [query, id] of cases) assert.equal(find(query)[0], id, query);
});

test('regions and states list their best-known mountain first', () => {
  const cases: Array<[string, string]> = [
    ['adk', 'mount-marcy'],
    ['adirondacks', 'mount-marcy'],
    ['white mountains', 'mount-washington'],
    ['vermont', 'mount-mansfield'],
    ['vt', 'mount-mansfield'],
    ['maine', 'katahdin'],
    ['catskills', 'slide-mountain'],
  ];
  for (const [query, id] of cases) assert.equal(find(query)[0], id, query);
});

test('another name finds the place and says why', () => {
  const [first] = searchPickerPlaces(places, { query: 'tuckerman', kind: 'all' });
  assert.equal(pickerPlaceId(first.row), 'mount-washington');
  assert.equal(first.via, 'Tuckerman Ravine');
  assert.equal(searchPickerPlaces(places, { query: 'washington', kind: 'all' })[0].via, null);
});

test('spelling is forgiven only when nothing matches as typed', () => {
  assert.equal(find('washingtn')[0], 'mount-washington');
  assert.equal(find('kathadin')[0], 'katahdin');
  assert.equal(find('algonguin')[0], 'algonquin-peak');
  assert.equal(find('mansfeild')[0], 'mount-mansfield');
  assert.deepEqual(find('marcy'), ['mount-marcy']);
  assert.deepEqual(find('tuck'), ['mount-washington', 'pinkham-notch'], 'not Nantucket');
  assert.deepEqual(find('zzzzzz'), []);
});

test('the kind chip narrows a search', () => {
  assert.deepEqual(find('washington', 'freshwater'), []);
  assert.ok(find('saco', 'freshwater').length > 0);
});

test('every alias names a place and region the picker has', () => {
  const ids = new Set(places.map(pickerPlaceId));
  const regions = new Set(places.map((row) => row.sectionTitle));
  for (const id of Object.keys(aliasConfig.places)) assert.ok(ids.has(id), id);
  for (const region of Object.keys(aliasConfig.regions)) assert.ok(regions.has(region), region);
});
