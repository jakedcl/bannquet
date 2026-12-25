import { and, eq, sql } from 'drizzle-orm';
import { getDb } from '@/db';
import { catalogEntries, catalogPlaces } from '@/db/schema';
import { assertUnderNextDataCacheLimit } from '@/lib/catalog/cache-limit';
import { catalogEntrySelect, catalogPlaceSelect } from '@/lib/catalog/entry-select';
import { catalogRowToItem } from '@/lib/catalog/entry-row';
import { wrapCatalogRequestCache } from '@/lib/catalog/wrap-request-cache';
import type { CatalogItem, CatalogKind } from '@/lib/catalog/types';

const CATALOG_CACHE_TAGS = ['catalog', 'site-search'] as const;

/** States that appear on freshwater board rows. */
export const FRESHWATER_BOARD_STATE_CODES = [
  'ct',
  'ma',
  'me',
  'nh',
  'nj',
  'ny',
  'pa',
  'ri',
  'vt',
] as const;

// The production saltwater rows alone serialize to over 4 MB.
const SALTWATER_SHARD_COUNT = 16;
// Freshwater is larger still; the production `other` bucket alone exceeded 9 MB.
const FRESHWATER_SHARD_COUNT = 32;

const STATIC_KIND_CHUNKS: CatalogKind[] = [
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

export type CatalogChunkId =
  | { type: 'kind'; kind: CatalogKind }
  | { type: 'saltwater'; bucket: number }
  | { type: 'freshwater'; bucket: number };

export function catalogChunkIds(): CatalogChunkId[] {
  const chunks: CatalogChunkId[] = STATIC_KIND_CHUNKS.map((kind) => ({ type: 'kind', kind }));
  for (let bucket = 0; bucket < FRESHWATER_SHARD_COUNT; bucket++) {
    chunks.push({ type: 'freshwater', bucket });
  }
  for (let bucket = 0; bucket < SALTWATER_SHARD_COUNT; bucket++) {
    chunks.push({ type: 'saltwater', bucket });
  }
  return chunks;
}

function chunkCacheKey(chunk: CatalogChunkId): string {
  if (chunk.type === 'kind') return `catalog-chunk-v5-${chunk.kind}`;
  if (chunk.type === 'saltwater') return `catalog-chunk-v6-saltwater_spot-${chunk.bucket}`;
  return `catalog-chunk-v7-freshwater_spot-${chunk.bucket}`;
}

async function readCatalogChunk(chunk: CatalogChunkId): Promise<CatalogItem[]> {
  const db = getDb();
  let where;
  if (chunk.type === 'kind') {
    where = eq(catalogEntries.kind, chunk.kind);
  } else {
    const [kind, shardCount] = chunk.type === 'saltwater'
      ? (['saltwater_spot', SALTWATER_SHARD_COUNT] as const)
      : (['freshwater_spot', FRESHWATER_SHARD_COUNT] as const);
    // Every row belongs to exactly one bucket, including rows without state.
    // Bitmask keeps PostgreSQL's signed hash in a nonnegative bucket.
    where = and(
      eq(catalogEntries.kind, kind),
      sql`(hashtext(${catalogEntries.id}::text) & ${shardCount - 1}::integer) = ${chunk.bucket}::integer`,
    );
  }

  const rows = await db
    .select({ entry: catalogEntrySelect, place: catalogPlaceSelect })
    .from(catalogEntries)
    .leftJoin(catalogPlaces, eq(catalogEntries.placeId, catalogPlaces.id))
    .where(where);

  const items = rows.map(({ entry, place }) => catalogRowToItem(entry, place));
  if (chunk.type === 'freshwater') {
    for (const item of items) {
      if (item.meta && 'wire' in item.meta) {
        const meta = { ...item.meta };
        delete meta.wire;
        item.meta = meta;
      }
    }
  }
  assertUnderNextDataCacheLimit(items, chunkCacheKey(chunk));
  return items;
}

const chunkLoaders = new Map<string, () => Promise<CatalogItem[]>>();

function loadCatalogChunk(chunk: CatalogChunkId): Promise<CatalogItem[]> {
  const key = chunkCacheKey(chunk);
  let loader = chunkLoaders.get(key);
  if (!loader) {
    loader = wrapCatalogRequestCache(
      key,
      () => readCatalogChunk(chunk),
      { revalidate: 3600, tags: [...CATALOG_CACHE_TAGS] },
    );
    chunkLoaders.set(key, loader);
  }
  return loader();
}

/** Full catalog from sharded Postgres reads (each shard cached under 2 MB). */
export async function loadCatalogItemsFromChunks(): Promise<CatalogItem[]> {
  const parts = await Promise.all(catalogChunkIds().map((chunk) => loadCatalogChunk(chunk)));
  return parts.flat();
}