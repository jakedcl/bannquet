import assert from 'node:assert/strict';
import test from 'node:test';
import { buildCatalogMemory } from '@/lib/catalog/build-memory';
import { queryCatalog } from '@/lib/catalog/query';
import { catalogItemToCommand, catalogToCommandItems } from '@/lib/catalog/to-command';
import type { CatalogItem } from '@/lib/catalog/types';

test('in-memory catalog has mountains, stations and pages', () => {
  const items = buildCatalogMemory();
  assert.ok(items.length > 200);
  assert.ok(items.some((row) => row.kind === 'weather_station'));
  assert.ok(items.some((row) => row.kind === 'mountain'));
  assert.ok(items.some((row) => row.kind === 'menu_page'));
});

test('queryCatalog filters by kind and free text', () => {
  const items = buildCatalogMemory();
  const mountains = queryCatalog(items, { kinds: ['mountain'], q: 'marcy', limit: 5 });
  assert.ok(mountains.length >= 1);
  assert.ok(mountains.every((row) => row.kind === 'mountain'));
});

test('freshwater_spot catalog rows map for gauge pages and fishing-map links', () => {
  const base: CatalogItem = {
    id: 'freshwater:test',
    slug: null,
    kind: 'freshwater_spot',
    name: 'Silvermine Lake',
    region: 'NY · lake',
    state: 'ny',
    lat: 41.29,
    lng: -74.05,
    elevationFt: null,
    tags: ['lake'],
    href: '/map?lat=41.29&lng=-74.05&zoom=12&preset=fish&selected=freshwater%3Atest',
    mapHref: '/map?lat=41.29&lng=-74.05&zoom=12&preset=fish&selected=freshwater%3Atest',
    sourceId: null,
    where: 'water',
    meta: {},
    searchText: 'silvermine lake orange ny',
  };
  assert.ok(catalogItemToCommand({ ...base, href: '/fishing/01374500' }));
  assert.ok(catalogItemToCommand(base));
  assert.equal(catalogItemToCommand({ ...base, href: '/fishing/freshwater?state=ny&q=Silvermine%20Lake' }), null);
  assert.equal(catalogItemToCommand({ ...base, href: 'https://example.com' }), null);
});

test('catalog maps to command search items', () => {
  const commands = catalogToCommandItems(buildCatalogMemory());
  assert.ok(commands.some((row) => row.category === 'stations'));
  assert.ok(commands.some((row) => row.category === 'pages'));
});

test('catalog does not duplicate the same mountain href', () => {
  const items = buildCatalogMemory();
  const marcy = items.filter((row) => row.href === '/places/mount-marcy');
  assert.equal(marcy.length, 1);
  assert.equal(marcy[0]?.kind, 'mountain');
});