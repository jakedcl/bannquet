import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import {
  COMMUNITY_MAP_SEARCH_GROUPS,
  BACKCOUNTRY_MAP_SEARCH_GROUPS,
  FISHING_MAP_SEARCH_GROUPS,
  WEATHER_MAP_SEARCH_GROUPS,
  matchesMapHubQuery,
  searchMapHubIndex,
  type MapHubSearchItem,
} from '@/lib/maps/map-hub-search';

const sample: MapHubSearchItem[] = [
  {
    id: '1',
    group: 'peak',
    title: 'Mount Marcy',
    subtitle: '5,344 ft',
    href: '/peaks/adk46_marcy',
    mapHref: '/map/community?lat=44&lng=-74&zoom=12',
    search: 'mount marcy adk peak',
  },
  {
    id: '2',
    group: 'freshwater',
    title: 'Ausable River',
    subtitle: 'River · NY',
    href: '/fishing/04279310',
    mapHref: '/map/fishing?lat=44&lng=-73&zoom=12',
    search: 'ausable river ny freshwater',
  },
  {
    id: '3',
    group: 'pin',
    title: 'Lean-to night',
    subtitle: 'Jake',
    href: '/pins/abc',
    mapHref: '/map/community?pin=abc',
    search: 'lean-to night jake pin',
  },
  {
    id: '4',
    group: 'backcountry_sites',
    title: 'Lake Colden',
    subtitle: 'shelter · NY',
    href: null,
    mapHref: '/map/backcountry?lat=44&lng=-73&zoom=12',
    search: 'lake colden shelter ny backcountry',
  },
];

describe('map hub search', () => {
  test('matches query against search haystack', () => {
    assert.ok(matchesMapHubQuery(sample[0]!, 'marcy'));
    assert.ok(!matchesMapHubQuery(sample[0]!, 'ausable'));
  });

  test('groups results and caps per group', () => {
    const groups = searchMapHubIndex(sample, 'river', 5);
    assert.deepEqual(
      groups.map((group) => group.group),
      ['freshwater'],
    );
    assert.equal(groups[0]?.items[0]?.title, 'Ausable River');
  });

  test('empty query returns nothing', () => {
    assert.deepEqual(searchMapHubIndex(sample, ''), []);
    assert.deepEqual(searchMapHubIndex(sample, '   '), []);
  });

  test('groups option limits results to that map', () => {
    const groups = searchMapHubIndex(sample, 'marcy', 5, { groups: COMMUNITY_MAP_SEARCH_GROUPS });
    assert.deepEqual(
      groups.map((g) => g.group),
      ['peak'],
    );
    const noFish = searchMapHubIndex(sample, 'river', 5, { groups: COMMUNITY_MAP_SEARCH_GROUPS });
    assert.equal(noFish.length, 0);
  });

  test('fishing groups option keeps freshwater and saltwater only', () => {
    const groups = searchMapHubIndex(sample, 'river', 5, { groups: FISHING_MAP_SEARCH_GROUPS });
    assert.deepEqual(
      groups.map((g) => g.group),
      ['freshwater'],
    );
    const marcy = searchMapHubIndex(sample, 'marcy', 5, { groups: FISHING_MAP_SEARCH_GROUPS });
    assert.equal(marcy.length, 0);
  });

  test('backcountry groups option keeps backcountry buckets only', () => {
    const groups = searchMapHubIndex(sample, 'colden', 5, { groups: BACKCOUNTRY_MAP_SEARCH_GROUPS });
    assert.deepEqual(
      groups.map((g) => g.group),
      ['backcountry_sites'],
    );
    const marcy = searchMapHubIndex(sample, 'marcy', 5, { groups: BACKCOUNTRY_MAP_SEARCH_GROUPS });
    assert.equal(marcy.length, 0);
  });

  test('weather groups option keeps weather buckets only', () => {
    const weatherPlace: MapHubSearchItem = {
      id: 'whiteface',
      group: 'weather_place',
      title: 'Whiteface',
      subtitle: 'Adirondacks',
      href: '/weather/ny/foo/whiteface',
      mapHref: '/map/weather?lat=44&lng=-73&zoom=12',
      search: 'whiteface adirondacks weather',
    };
    const withWeather = [...sample, weatherPlace];
    const groups = searchMapHubIndex(withWeather, 'whiteface', 5, { groups: WEATHER_MAP_SEARCH_GROUPS });
    assert.deepEqual(
      groups.map((g) => g.group),
      ['weather_place'],
    );
    const marcy = searchMapHubIndex(withWeather, 'marcy', 5, { groups: WEATHER_MAP_SEARCH_GROUPS });
    assert.equal(marcy.length, 0);
  });
});