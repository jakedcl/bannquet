import assert from 'node:assert/strict';
import test from 'node:test';
import { buildCatalogMemory } from '@/lib/catalog/build-memory';
import { queryCatalog } from '@/lib/catalog/query';
import { catalogToCommandItems } from '@/lib/catalog/to-command';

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