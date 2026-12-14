import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import {
  COMMUNITY_MAP_SEARCH_GROUPS,
  BACKCOUNTRY_MAP_SEARCH_GROUPS,
  FISHING_MAP_SEARCH_GROUPS,
  WEATHER_MAP_SEARCH_GROUPS,
  MAP_HUB_SEARCH_CACHE_CONTROL,
  mapHubSearchIndexPath,
  matchesMapHubQuery,
  parseMapHubSearchSlice,
  searchMapHubIndex,
  sliceMapHubSearchItems,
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
    mapHref: '/map/backcountry?pin=abc&lat=44&lng=-74&zoom=13',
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
describe('map hub search slices', () => {
  const withMember: MapHubSearchItem[] = [
    ...sample,
    {
      id: 'm1',
      group: 'member',
      title: 'jake dcl',
      subtitle: 'NY',
      href: '/user/jakedcl',
      mapHref: null,
      search: 'jake dcl jakedcl ny member',
    },
  ];

  test('missing map param keeps the full index', () => {
    assert.equal(parseMapHubSearchSlice(null), null);
    assert.equal(parseMapHubSearchSlice(''), null);
    assert.equal(sliceMapHubSearchItems(withMember, null).length, withMember.length);
    assert.equal(mapHubSearchIndexPath(), '/api/map/hub-search');
    assert.equal(mapHubSearchIndexPath(null), '/api/map/hub-search');
  });

  test('unknown map param is rejected', () => {
    assert.equal(parseMapHubSearchSlice('communitys'), undefined);
    assert.equal(parseMapHubSearchSlice('all'), undefined);
  });

  test('fishing slice keeps only fishing groups', () => {
    assert.equal(parseMapHubSearchSlice('fishing'), 'fishing');
    const sliced = sliceMapHubSearchItems(withMember, 'fishing');
    assert.deepEqual(
      sliced.map((item) => item.group),
      ['freshwater'],
    );
    assert.equal(mapHubSearchIndexPath('fishing'), '/api/map/hub-search?map=fishing');
  });

  test('backcountry and weather slices exclude other maps and members', () => {
    assert.deepEqual(
      sliceMapHubSearchItems(withMember, 'backcountry').map((item) => item.id),
      ['4'],
    );
    assert.deepEqual(
      sliceMapHubSearchItems(withMember, 'weather').map((item) => item.id),
      [],
    );
    const weatherPlace: MapHubSearchItem = {
      id: 'whiteface',
      group: 'weather_place',
      title: 'Whiteface',
      subtitle: 'Adirondacks',
      href: '/weather/ny/foo/whiteface',
      mapHref: '/map/weather?lat=44&lng=-73&zoom=12',
      search: 'whiteface adirondacks weather',
    };
    assert.deepEqual(
      sliceMapHubSearchItems([...withMember, weatherPlace], 'weather').map((item) => item.id),
      ['whiteface'],
    );
  });

  test('searching a slice matches searching the full index with that map groups option', () => {
    const query = 'lake';
    const sliced = sliceMapHubSearchItems(withMember, 'backcountry');
    assert.deepEqual(
      searchMapHubIndex(sliced, query, 8, { groups: BACKCOUNTRY_MAP_SEARCH_GROUPS }),
      searchMapHubIndex(withMember, query, 8, { groups: BACKCOUNTRY_MAP_SEARCH_GROUPS }),
    );
    const fishSliced = sliceMapHubSearchItems(withMember, 'fishing');
    assert.deepEqual(
      searchMapHubIndex(fishSliced, 'river', 8, { groups: FISHING_MAP_SEARCH_GROUPS }),
      searchMapHubIndex(withMember, 'river', 8, { groups: FISHING_MAP_SEARCH_GROUPS }),
    );
  });

  test('browser cache control includes max-age next to s-maxage', () => {
    assert.equal(
      MAP_HUB_SEARCH_CACHE_CONTROL,
      'public, max-age=600, s-maxage=600, stale-while-revalidate=3600',
    );
  });
});
