import assert from 'node:assert/strict';
import test from 'node:test';
import {
  normalizeSearchText,
  searchSiteIndex,
  siteSearchMeta,
  sitePageItems,
  type SiteSearchItem,
} from './site-search';
import { hubItemsToSearchItems, mountainSearchItems } from './site-search-index';
import type { MapHubSearchItem } from './maps/map-hub-search';

const index: SiteSearchItem[] = [
  { t: 'Mount Marcy', k: 'mountain', h: '/weather/new-york/high-peaks/mount-marcy', p: 'High Peaks · NY · 5,344 ft' },
  { t: 'Marcy Dam', k: 'pin', h: '/pins/1', p: 'Keene Valley' },
  { t: 'Dix Mountain', k: 'mountain', h: '/peaks/dix', p: 'High Peaks · NY' },
  { t: 'Bear Mountain', k: 'mountain', h: '/weather/new-york/hudson/bear-mountain', p: 'NY' },
  { t: 'Bear Brook', k: 'river', h: '/fishing/01350000', p: 'River' },
  { t: 'Ann Bearden', k: 'member', h: '/user/ann', p: 'Catskills' },
];

test('normalize drops accents, punctuation and case', () => {
  assert.equal(normalizeSearchText('  Mt. Marcy’s  Dam! '), 'mt marcys dam');
  assert.equal(normalizeSearchText('Café'), 'cafe');
});

test('a mountain beats a pin with the same word, and a title start beats a place match', () => {
  assert.deepEqual(searchSiteIndex(index, 'marcy').map((r) => r.t), ['Mount Marcy', 'Marcy Dam']);
  assert.deepEqual(searchSiteIndex(index, 'dix').map((r) => r.t), ['Dix Mountain']);
  assert.deepEqual(searchSiteIndex(index, 'bear').map((r) => r.t), ['Bear Mountain', 'Bear Brook', 'Ann Bearden']);
});

test('every word must match, in the title or the place text', () => {
  assert.deepEqual(searchSiteIndex(index, 'marcy high').map((r) => r.t), ['Mount Marcy']);
  assert.deepEqual(searchSiteIndex(index, 'marcy nowhere'), []);
  assert.deepEqual(searchSiteIndex(index, '   '), []);
});

test('results are limited', () => {
  assert.equal(searchSiteIndex(index, 'a', 2).length, 2);
});

test('menu pages are searchable and labelled with their section', () => {
  const pages = sitePageItems();
  const found = searchSiteIndex(pages, 'radar');
  assert.equal(found[0]?.h, '/weather/radar');
  assert.equal(siteSearchMeta(found[0]), 'Page · Conditions');
  assert.ok(searchSiteIndex(pages, 'sources').some((item) => item.h === '/sources'));
  assert.ok(searchSiteIndex(pages, 'peak finder').some((item) => item.h === '/peak-finder'));
});

test('mountains come from the merged list and reach marcy, dix and bear', () => {
  const mountains = mountainSearchItems();
  for (const word of ['marcy', 'dix', 'bear']) {
    assert.ok(searchSiteIndex(mountains, word).some((item) => item.k === 'mountain'), word);
  }
  assert.ok(mountains.every((item) => item.h.startsWith('/')));
});

test('hub rows keep only gauges, tide stations, stations, pins, routes and members with a local link', () => {
  const row = (over: Partial<MapHubSearchItem>): MapHubSearchItem => ({
    id: 'x', group: 'pin', title: 'T', subtitle: null, href: '/pins/x', mapHref: null, search: '', ...over,
  });
  const out = hubItemsToSearchItems([
    row({ group: 'freshwater', href: '/fishing/01350000', title: 'Gauge' }),
    row({ group: 'freshwater', href: '/fishing/freshwater?x=1', title: 'Lake' }),
    row({ group: 'saltwater', href: '/fishing/saltwater/station/8518750', title: 'The Battery' }),
    row({ group: 'saltwater', href: null, title: 'No link' }),
    row({ group: 'weather_station', href: '/weather/stations/KMWN', title: 'Station' }),
    row({ group: 'member', href: '/user/ann', title: 'Ann' }),
    row({ group: 'backcountry_trails', href: '/map/backcountry', title: 'Trail' }),
    row({ group: 'peak', href: '/peaks/x', title: 'Peak' }),
    row({ group: 'pin', href: 'https://example.com', title: 'External' }),
  ]);
  assert.deepEqual(out.map((item) => item.t), ['Gauge', 'The Battery', 'Station', 'Ann']);
  assert.deepEqual(Object.keys(out[0]).sort(), ['h', 'k', 'p', 't']);
});
