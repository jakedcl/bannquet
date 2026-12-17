import assert from 'node:assert/strict';
import test from 'node:test';
import {
  COMMAND_SEARCH_CATEGORY_LABELS,
  commandSearchCanShowOnMap,
  commandSearchMapHref,
  commandSearchOpenHref,
  commandSearchQuickActions,
  hubGroupToCommandCategory,
  searchCommandIndex,
  type CommandSearchItem,
} from './command-search';
import { hubRowToCommand } from './command-search-static';

const sample: CommandSearchItem[] = [
  {
    id: '1',
    title: 'Mount Marcy',
    subtitle: 'High Peaks · NY',
    category: 'mountains',
    href: '/places/mount-marcy',
    mapHref: '/map?lat=44&lng=-74&zoom=12&preset=weather',
  },
  {
    id: '2',
    title: 'Ausable River',
    subtitle: 'River gauge',
    category: 'freshwater',
    href: '/fishing/04279310',
    mapHref: '/map?lat=44&lng=-73&zoom=12&preset=fish',
  },
  {
    id: '3',
    title: 'Winter Storm Warning',
    subtitle: 'Northern NY',
    category: 'alerts',
    href: '/weather/alerts',
    mapHref: '/map?preset=weather',
    severity: 'Moderate',
  },
  {
    id: '4',
    title: 'Radar',
    subtitle: 'Conditions',
    category: 'pages',
    href: '/weather/radar',
    mapHref: null,
  },
];

test('hub groups map to command palette categories', () => {
  assert.equal(hubGroupToCommandCategory('weather_place'), 'mountains');
  assert.equal(hubGroupToCommandCategory('weather_station'), 'stations');
  assert.equal(hubGroupToCommandCategory('weather_webcam'), 'cameras');
  assert.equal(hubGroupToCommandCategory('pin'), 'community');
});

test('search respects category filter and scoring', () => {
  assert.deepEqual(
    searchCommandIndex(sample, 'marcy', { filter: 'mountains' }).map((r) => r.title),
    ['Mount Marcy'],
  );
  assert.deepEqual(searchCommandIndex(sample, 'radar').map((r) => r.href), ['/weather/radar']);
  assert.deepEqual(searchCommandIndex(sample, 'winter', { filter: 'alerts' }).map((r) => r.title), [
    'Winter Storm Warning',
  ]);
});

test('open and map href helpers', () => {
  const mountain = sample[0]!;
  assert.equal(commandSearchOpenHref(mountain), '/places/mount-marcy');
  assert.equal(commandSearchMapHref(mountain), mountain.mapHref);
  assert.ok(commandSearchCanShowOnMap(mountain));
  const page = sample[3]!;
  assert.equal(commandSearchMapHref(page), null);
  assert.equal(commandSearchCanShowOnMap(page), false);
  const alert = sample[2]!;
  assert.equal(commandSearchMapHref(alert), '/map?preset=weather');
});

test('quick actions include map and peak finder', () => {
  const quick = commandSearchQuickActions();
  assert.ok(quick.some((row) => row.href === '/map'));
  assert.ok(quick.some((row) => row.href === '/peak-finder'));
  assert.ok(quick.every((row) => row.category === 'pages'));
  assert.equal(COMMAND_SEARCH_CATEGORY_LABELS.pages, 'Pages');
});

test('hub row conversion skips external freshwater rows', () => {
  const item = hubRowToCommand({
    id: 'lake',
    group: 'freshwater',
    title: 'Lake',
    subtitle: null,
    href: '/fishing/freshwater?x=1',
    mapHref: '/map?preset=fish',
    search: 'lake',
  });
  assert.equal(item, null);
  const gauge = hubRowToCommand({
    id: 'g',
    group: 'freshwater',
    title: 'Gauge',
    subtitle: null,
    href: '/fishing/01350000',
    mapHref: '/map?preset=fish',
    search: 'gauge',
  });
  assert.equal(gauge?.category, 'freshwater');
});