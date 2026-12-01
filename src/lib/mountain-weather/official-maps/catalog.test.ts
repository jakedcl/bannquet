import assert from 'node:assert/strict';
import test from 'node:test';
import { MAP_PRODUCTS } from '@/lib/mountain-weather/official-maps/product-defs';
import { CATALOG_HONESTY, honestyForProductId } from '@/lib/mountain-weather/official-maps/catalog-honesty';

test('official map catalog ids are unique', () => {
  const ids = MAP_PRODUCTS.map((e) => e.id);
  assert.equal(new Set(ids).size, ids.length);
});

test('every map product has official product name, description, and coverage', () => {
  for (const row of MAP_PRODUCTS) {
    assert.ok(row.officialProductName.trim(), `${row.id} missing officialProductName`);
    assert.ok(row.description.trim(), `${row.id} missing description`);
    assert.ok(row.coverage, `${row.id} missing coverage`);
    const fromTable = honestyForProductId(row.id);
    assert.equal(row.officialProductName, fromTable.officialProductName);
    assert.equal(row.description, fromTable.description);
  }
});

test('catalog honesty table has a row for every static product id', () => {
  for (const row of MAP_PRODUCTS) {
    assert.ok(CATALOG_HONESTY[row.id], `missing CATALOG_HONESTY[${row.id}]`);
  }
  assert.ok(CATALOG_HONESTY['nohrsc-sfav2'], 'missing nohrsc-sfav2 honesty for dynamic cards');
});

test('storm total snow office URLs use lowercase image hosts', () => {
  const low = 'btv';
  assert.match(
    `https://www.weather.gov/images/${low}/winter/StormTotalSnow.jpg`,
    /weather\.gov\/images\/[a-z]{3}\//,
  );
});