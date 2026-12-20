import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { buildCatalogMemory } from '@/lib/catalog/build-memory';
import { FRESHWATER_BOARD_STATE_CODES } from '@/lib/catalog/load-chunks';
import { NEXT_DATA_CACHE_MAX_BYTES, jsonUtf8Bytes } from '@/lib/catalog/cache-limit';
import { catalogEntrySelect } from '@/lib/catalog/entry-select';
import { catalogToCommandItemsDeduped } from '@/lib/catalog/tide-command';
import type { CatalogItem, CatalogKind } from '@/lib/catalog/types';

const STATIC_KINDS: CatalogKind[] = [
  'mountain',
  'peak',
  'weather_place',
  'weather_station',
  'webcam',
  'river_gauge',
  'tide_station',
  'saltwater_spot',
  'place',
  'menu_page',
];

function memoryChunks(items: CatalogItem[]): CatalogItem[][] {
  const chunks: CatalogItem[][] = [];
  for (const kind of STATIC_KINDS) {
    chunks.push(items.filter((row) => row.kind === kind));
  }
  for (const state of FRESHWATER_BOARD_STATE_CODES) {
    chunks.push(items.filter((row) => row.kind === 'freshwater_spot' && row.state === state));
  }
  chunks.push(
    items.filter(
      (row) =>
        row.kind === 'freshwater_spot' &&
        (row.state == null || !FRESHWATER_BOARD_STATE_CODES.includes(row.state as (typeof FRESHWATER_BOARD_STATE_CODES)[number])),
    ),
  );
  return chunks;
}

test('catalog entry projection omits search_vector', () => {
  assert.ok(!('searchVector' in catalogEntrySelect));
  const src = readFileSync(new URL('./entry-select.ts', import.meta.url), 'utf8');
  assert.doesNotMatch(src, /searchVector:\s*catalogEntries/);
});

test('sharded catalog chunks stay under Next data cache limit (seed data)', () => {
  const items = buildCatalogMemory();
  for (const chunk of memoryChunks(items)) {
    if (chunk.length === 0) continue;
    const bytes = jsonUtf8Bytes(chunk);
    assert.ok(
      bytes < NEXT_DATA_CACHE_MAX_BYTES,
      `chunk ${chunk[0]?.kind} (${chunk.length} rows) is ${bytes} bytes`,
    );
  }
});

test('catalog command static index stays under cache limit (seed data)', () => {
  const items = catalogToCommandItemsDeduped(buildCatalogMemory());
  const bytes = jsonUtf8Bytes(items);
  assert.ok(bytes < NEXT_DATA_CACHE_MAX_BYTES, `command catalog static is ${bytes} bytes`);
});

test('nearest station server path does not load full catalog', () => {
  const src = readFileSync(new URL('../nearest-catalog-station.ts', import.meta.url), 'utf8');
  assert.doesNotMatch(src, /loadCatalogItems/);
});