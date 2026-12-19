import assert from 'node:assert/strict';
import test from 'node:test';
import {
  normalizeSearchText,
  searchSiteIndex,
  siteSearchMeta,
  sitePageItems,
  type SiteSearchItem,
} from './site-search';
import { commandItemsToSiteSearch } from './command-search-bridge';
import type { CommandSearchItem } from './command-search';

const index: SiteSearchItem[] = [
  { t: 'Mount Marcy', k: 'mountain', h: '/places/mount-marcy', p: 'High Peaks · NY · 5,344 ft' },
  { t: 'Marcy Dam', k: 'pin', h: '/pins/1', p: 'Keene Valley' },
  { t: 'Dix Mountain', k: 'mountain', h: '/peaks/dix', p: 'High Peaks · NY' },
  { t: 'Bear Mountain', k: 'mountain', h: '/places/bear-mountain', p: 'NY' },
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
  const stations = searchSiteIndex(pages, 'stations');
  assert.ok(stations.some((item) => item.h === '/weather?tab=stations'));
  assert.equal(siteSearchMeta(stations.find((item) => item.h === '/weather?tab=stations')!), 'Page · Conditions');
  assert.ok(searchSiteIndex(pages, 'alerts').some((item) => item.h.includes('now=alerts')));
  assert.ok(searchSiteIndex(pages, 'posts').some((item) => item.h === '/posts'));
  assert.equal(siteSearchMeta(searchSiteIndex(pages, 'posts')[0]!), 'Page · Community');
  assert.ok(searchSiteIndex(pages, 'sources').some((item) => item.h === '/sources'));
  const peak = searchSiteIndex(pages, 'peak finder').find((item) => item.h === '/peak-finder');
  assert.ok(peak);
  assert.equal(siteSearchMeta(peak!), 'Page · Community');
  assert.equal(siteSearchMeta(searchSiteIndex(pages, 'map')[0]!), 'Page · Map');
});

test('mountain-shaped site rows reach marcy, dix and bear', () => {
  const mountains: SiteSearchItem[] = [
    { t: 'Mount Marcy', k: 'mountain', h: '/places/mount-marcy', p: 'High Peaks · NY' },
    { t: 'Dix Mountain', k: 'mountain', h: '/peaks/dix', p: 'NY' },
    { t: 'Bear Mountain', k: 'mountain', h: '/places/bear-mountain', p: 'NY' },
  ];
  for (const word of ['marcy', 'dix', 'bear']) {
    assert.ok(searchSiteIndex(mountains, word).some((item) => item.k === 'mountain'), word);
  }
});

test('command index rows keep only gauges, tide stations, stations, pins, routes and members with a local link', () => {
  const row = (over: Partial<CommandSearchItem>): CommandSearchItem => ({
    id: 'catalog:x', title: 'T', subtitle: null, category: 'community', href: '/pins/x', mapHref: null, ...over,
  });
  const out = commandItemsToSiteSearch([
    row({ category: 'freshwater', href: '/fishing/01350000', title: 'Gauge' }),
    row({ category: 'freshwater', href: '/fishing/freshwater?x=1', title: 'Lake' }),
    row({ category: 'saltwater', href: '/fishing/saltwater/station/8518750', title: 'The Battery' }),
    row({ category: 'saltwater', href: '/map', title: 'No link' }),
    row({ category: 'stations', href: '/weather/stations/KMWN', title: 'Station' }),
    row({ category: 'community', href: '/user/ann', title: 'Ann' }),
    row({ category: 'community', href: '/map', mapHref: '/map/backcountry', title: 'Trail' }),
    row({ category: 'mountains', href: '/peaks/x', title: 'Peak' }),
    row({ category: 'community', href: 'https://example.com', title: 'External' }),
  ]);
  assert.deepEqual(out.map((item) => item.t), ['Gauge', 'The Battery', 'Station', 'Ann']);
  assert.deepEqual(Object.keys(out[0]!).sort(), ['h', 'k', 'p', 't']);
});
