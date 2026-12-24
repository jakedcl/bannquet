import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { before, test } from 'node:test';
import { catalogToCommandItemsDeduped } from '@/lib/catalog/tide-command';
import { commandItemsToSearchIndexCards } from '@/lib/search-index/project';
import { searchIndexCards } from '@/lib/search-index/search';
import {
  catalogPeakShouldSkipForSearch,
  buildMountainCatalogIndexes,
  catalogItemToMountainCommand,
} from '@/lib/catalog/paired-peak-command';
import { primePeakPairingCatalog } from '@/lib/catalog/peak-pairing-catalog.server';
import type { CatalogItem } from '@/lib/catalog/types';

before(async () => {
  await primePeakPairingCatalog();
});

test('search peak pairing reads catalog tables, not git pair or challenge files', () => {
  const pairing = readFileSync(resolve(import.meta.dirname, 'paired-peak-command.ts'), 'utf8');
  const catalog = readFileSync(resolve(import.meta.dirname, 'peak-pairing-catalog.server.ts'), 'utf8');
  const runtime = readFileSync(resolve(import.meta.dirname, '../command-search-catalog.ts'), 'utf8');
  assert.equal(pairing.includes('list-pairs.json'), false);
  assert.equal(pairing.includes('FromFiles'), false);
  assert.equal(catalog.includes('loadCatalogItems('), false);
  assert.match(catalog, /catalogPeakPairs/);
  assert.match(runtime, /primePeakPairingCatalog/);
});

function mountainAlgonquin(): CatalogItem {
  return {
    id: 'mountain:algonquin-peak',
    slug: 'algonquin-peak',
    kind: 'mountain',
    name: 'Algonquin Peak',
    region: 'Adirondacks',
    state: 'ny',
    lat: 44.14,
    lng: -73.98,
    elevationFt: 5114,
    tags: ['adk46'],
    href: '/places/algonquin-peak',
    mapHref: '/map/backcountry?lat=44.14&lng=-73.98',
    sourceId: 'algonquin-peak',
    where: 'land',
    meta: { peakSlugs: ['adk46_algonquin_peak'] },
    searchText: 'algonquin peak adirondacks',
  };
}

function peakAlgonquin(): CatalogItem {
  return {
    id: 'peak:adk46_algonquin_peak',
    slug: 'adk46_algonquin_peak',
    kind: 'peak',
    name: 'Algonquin Peak',
    region: 'Adirondacks',
    state: null,
    lat: 44.14,
    lng: -73.98,
    elevationFt: 5115,
    tags: ['adk46'],
    href: '/peaks/adk46_algonquin_peak',
    mapHref: '/map/community?lat=44.14&lng=-73.98',
    sourceId: 'adk46_algonquin_peak',
    where: 'land',
    meta: {},
    searchText: 'algonquin peak adk46',
  };
}

function peakGray(): CatalogItem {
  return {
    id: 'peak:adk46_gray_peak',
    slug: 'adk46_gray_peak',
    kind: 'peak',
    name: 'Gray Peak',
    region: 'Adirondack 46',
    state: null,
    lat: 44.1,
    lng: -73.9,
    elevationFt: 4840,
    tags: ['adk46'],
    href: '/peaks/adk46_gray_peak',
    mapHref: null,
    sourceId: 'adk46_gray_peak',
    where: 'land',
    meta: {},
    searchText: 'gray peak',
  };
}

test('catalogToCommandItemsDeduped drops paired peak when mountain place exists', () => {
  const commands = catalogToCommandItemsDeduped([mountainAlgonquin(), peakAlgonquin()]);
  assert.equal(commands.length, 1);
  assert.equal(commands[0]!.href, '/places/algonquin-peak');
  assert.equal(commands[0]!.id, 'catalog:mountain:algonquin-peak');
});

test('mountain command is enriched with challenge list subtitle and search extras', () => {
  const command = catalogItemToMountainCommand(mountainAlgonquin());
  assert.ok(command);
  assert.match(command!.subtitle ?? '', /ADK 46/);
  assert.ok(command!.searchExtras?.includes('adk46_algonquin_peak'));
  assert.ok(command!.searchExtras?.some((part) => part.toLowerCase().includes('adk')));
});

test('search index returns one Algonquin place and matches list short on mountain row', () => {
  const cards = commandItemsToSearchIndexCards(catalogToCommandItemsDeduped([mountainAlgonquin(), peakAlgonquin()]));
  const matches = searchIndexCards(cards, 'algonquin', { filter: 'place' });
  assert.equal(matches.length, 1);
  assert.equal(matches[0]!.href, '/places/algonquin-peak');
  assert.ok(searchIndexCards(cards, 'adk 46', { filter: 'place' }).some((card) => card.title === 'Algonquin Peak'));
});

test('unpaired peak rows stay searchable', () => {
  const commands = catalogToCommandItemsDeduped([peakGray()]);
  assert.equal(commands.length, 1);
  assert.equal(commands[0]!.href, '/peaks/adk46_gray_peak');
});

test('catalogPeakShouldSkipForSearch drops paired and same-href duplicates', () => {
  const items = [mountainAlgonquin(), peakAlgonquin(), peakGray()];
  const { mountainsByPlaceId, mountainHrefSet } = buildMountainCatalogIndexes(items);
  assert.equal(catalogPeakShouldSkipForSearch(peakAlgonquin(), mountainsByPlaceId, mountainHrefSet), true);
  assert.equal(catalogPeakShouldSkipForSearch(peakGray(), mountainsByPlaceId, mountainHrefSet), false);
});