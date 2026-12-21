import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { buildCatalogMemory } from '@/lib/catalog/build-memory';
import { catalogChunkIds } from '@/lib/catalog/load-chunks';
import { NEXT_DATA_CACHE_MAX_BYTES, jsonUtf8Bytes } from '@/lib/catalog/cache-limit';
import { catalogEntrySelect } from '@/lib/catalog/entry-select';
import type { CatalogItem, CatalogKind } from '@/lib/catalog/types';

const STATIC_KINDS: CatalogKind[] = [
  'mountain',
  'peak',
  'weather_place',
  'weather_station',
  'webcam',
  'river_gauge',
  'tide_station',
  'place',
  'menu_page',
];

function memoryChunks(items: CatalogItem[]): CatalogItem[][] {
  const chunks: CatalogItem[][] = [];
  for (const kind of STATIC_KINDS) {
    chunks.push(items.filter((row) => row.kind === kind));
  }
  return chunks;
}

test('catalog entry projection omits search_vector', () => {
  assert.ok(!('searchVector' in catalogEntrySelect));
  const src = readFileSync(new URL('./entry-select.ts', import.meta.url), 'utf8');
  assert.doesNotMatch(src, /searchVector:\s*catalogEntries/);
});

test('static kind chunks stay under Next data cache limit (seed data)', () => {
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

test('saltwater uses 16 distinct shards, never one whole-kind cache entry', () => {
  const chunks = catalogChunkIds();
  assert.equal(chunks.some((chunk) => chunk.type === 'kind' && chunk.kind === 'saltwater_spot'), false);
  assert.deepEqual(
    chunks.flatMap((chunk) => chunk.type === 'saltwater' ? [chunk.bucket] : []),
    Array.from({ length: 16 }, (_, bucket) => bucket),
  );
});

test('freshwater uses 32 distinct hash buckets and no whole-kind chunk', () => {
  const chunks = catalogChunkIds();
  assert.equal(chunks.some((chunk) => chunk.type === 'kind' && chunk.kind === 'freshwater_spot'), false);
  assert.deepEqual(
    chunks.flatMap((chunk) => chunk.type === 'freshwater' ? [chunk.bucket] : []),
    Array.from({ length: 32 }, (_, bucket) => bucket),
  );
});

test('nearest station server path does not load full catalog', () => {
  const src = readFileSync(new URL('../nearest-catalog-station.ts', import.meta.url), 'utf8');
  assert.doesNotMatch(src, /loadCatalogItems/);
});