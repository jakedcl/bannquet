import assert from 'node:assert/strict';
import test from 'node:test';
import { officialMapCatalog } from '@/lib/mountain-weather/official-maps/catalog';

test('official map catalog ids are unique', () => {
  const ids = officialMapCatalog().map((e) => e.id);
  assert.equal(new Set(ids).size, ids.length);
});

test('storm total snow entries use lowercase image hosts', () => {
  for (const row of officialMapCatalog().filter((e) => e.id.endsWith('event-total-snow'))) {
    assert.match(row.imageUrl, /weather\.gov\/images\/[a-z]{3}\//);
  }
});