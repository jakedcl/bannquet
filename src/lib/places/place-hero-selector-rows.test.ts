import assert from 'node:assert/strict';
import test from 'node:test';
import { buildPoiBrowseRowsFromSeed } from '@/lib/poi-browse-data';
import {
  buildHomePlaceSelectorRows,
  homePlaceSelectorRowsFromCatalog,
  loadHomePlaceSelectorRows,
  orderHomePlaceSelectorRows,
} from '@/lib/places-directory';
import {
  buildPlaceHeroSelectorRows,
  heroSelectorRowsFromUnified,
} from '@/lib/places/place-hero-selector-rows';

test('catalog POI rows keep the file picker order, kinds, labels, and links', () => {
  const fileRows = buildHomePlaceSelectorRows();
  const shuffled = [...buildPoiBrowseRowsFromSeed()].reverse();
  const ordered = orderHomePlaceSelectorRows(shuffled, fileRows);
  assert.equal(ordered.length, fileRows.length);
  assert.deepEqual(heroSelectorRowsFromUnified(ordered), buildPlaceHeroSelectorRows());
  assert.deepEqual(
    ordered.map((row) => ({ id: row.id, kind: row.kind, name: row.name, href: row.href })),
    fileRows.map((row) => ({ id: row.id, kind: row.kind, name: row.name, href: row.href })),
  );
});

test('missing or empty catalog POI falls back to the file picker list', () => {
  const fileRows = buildHomePlaceSelectorRows();
  assert.deepEqual(homePlaceSelectorRowsFromCatalog(null), fileRows);
  assert.deepEqual(homePlaceSelectorRowsFromCatalog([]), fileRows);
});

test('catalog picker rows match the file picker when Postgres is seeded', async (t) => {
  if (!process.env.DATABASE_URL && !process.env.DATABASE_URL_UNPOOLED) {
    t.skip('no database');
    return;
  }
  process.env.BANNQUET_CATALOG_DIRECT = '1';
  const rows = await loadHomePlaceSelectorRows();
  const fileRows = buildHomePlaceSelectorRows();
  assert.equal(rows.length, fileRows.length);
  assert.deepEqual(
    rows.map((row) => ({ id: row.id, kind: row.kind, name: row.name, href: row.href })),
    fileRows.map((row) => ({ id: row.id, kind: row.kind, name: row.name, href: row.href })),
  );
});
