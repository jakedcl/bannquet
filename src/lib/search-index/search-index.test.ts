import assert from 'node:assert/strict';
import test from 'node:test';
import { commandItemToSearchIndexCard } from '@/lib/search-index/project';
import { searchIndexCards, searchIndexCardMapHref } from '@/lib/search-index/search';
import type { SearchIndexCard } from '@/lib/search-index/types';
import type { CommandSearchItem } from '@/lib/command-search';

const marcy: CommandSearchItem = {
  id: 'catalog:mountain:mount-marcy',
  title: 'Mount Marcy',
  subtitle: 'High Peaks · NY',
  category: 'mountains',
  href: '/places/mount-marcy',
  mapHref: '/map?lat=44.1&lng=-73.9&zoom=12&preset=weather',
};

test('command rows project to SearchIndexCard', () => {
  const card = commandItemToSearchIndexCard(marcy);
  assert.ok(card);
  assert.equal(card.type, 'place');
  assert.equal(card.domain, 'mountain');
  assert.equal(card.state, 'NY');
  assert.ok(card.coords);
});

test('searchIndexCards filters by type and scores query', () => {
  const cards: SearchIndexCard[] = [
    commandItemToSearchIndexCard(marcy)!,
    {
      id: 'map_image:radar',
      type: 'map_image',
      title: 'Northeast radar mosaic',
      href: '/?tab=radar',
      badge: 'MAP',
    },
  ];
  assert.deepEqual(searchIndexCards(cards, 'marcy', { filter: 'place' }).map((c) => c.title), ['Mount Marcy']);
  assert.equal(searchIndexCards(cards, 'radar', { filter: 'map_image' }).length, 1);
});

test('searchIndexCardMapHref falls back to coords', () => {
  const card = commandItemToSearchIndexCard({ ...marcy, mapHref: null })!;
  card.coords = { lat: 44, lon: -74 };
  const href = searchIndexCardMapHref(card);
  assert.ok(href?.includes('lat=44'));
});