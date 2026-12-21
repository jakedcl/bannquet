import { and, eq, isNull, notInArray, or, sql } from 'drizzle-orm';
import { getDb } from '@/db';
import { catalogEntries, catalogPlaces } from '@/db/schema';
import { assertUnderNextDataCacheLimit } from '@/lib/catalog/cache-limit';
import { catalogEntrySelect, catalogPlaceSelect } from '@/lib/catalog/entry-select';
import { catalogRowToItem } from '@/lib/catalog/entry-row';
import { wrapCatalogRequestCache } from '@/lib/catalog/wrap-request-cache';
import type { CatalogItem, CatalogKind } from '@/lib/catalog/types';

const CATALOG_CACHE_TAGS = ['catalog', 'site-search'] as const;

/** States that appear on freshwater board rows (also used to shard large `freshwater_spot` chunks). */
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
  | { type: 'freshwater'; state: (typeof FRESHWATER_BOARD_STATE_CODES)[number] | 'other' };

export function catalogChunkIds(): CatalogChunkId[] {
  const chunks: CatalogChunkId[] = STATIC_KIND_CHUNKS.map((kind) => ({ type: 'kind', kind }));
  for (const state of FRESHWATER_BOARD_STATE_CODES) {
    chunks.push({ type: 'freshwater', state });
  }
  chunks.push({ type: 'freshwater', state: 'other' });
  for (let bucket = 0; bucket < SALTWATER_SHARD_COUNT; bucket++) {
    chunks.push({ type: 'saltwater', bucket });
  }
  return chunks;
}

function chunkCacheKey(chunk: CatalogChunkId): string {
  if (chunk.type === 'kind') return `catalog-chunk-v5-${chunk.kind}`;
  if (chunk.type === 'saltwater') return `catalog-chunk-v6-saltwater_spot-${chunk.bucket}`;
  return `catalog-chunk-v5-freshwater_spot-${chunk.state}`;
}

async function readCatalogChunk(chunk: CatalogChunkId): Promise<CatalogItem[]> {
  const db = getDb();
  let where;
  if (chunk.type === 'kind') {
    where = eq(catalogEntries.kind, chunk.kind);
  } else if (chunk.type === 'saltwater') {
    // Bitmask keeps PostgreSQL's signed hash in a nonnegative bucket.
    where = and(
      eq(catalogEntries.kind, 'saltwater_spot'),
      sql`(hashtext(${catalogEntries.id}::text) & ${SALTWATER_SHARD_COUNT - 1}::integer) = ${chunk.bucket}::integer`,
    );
  } else if (chunk.state === 'other') {
    where = and(
      eq(catalogEntries.kind, 'freshwater_spot'),
      or(isNull(catalogPlaces.state), notInArray(catalogPlaces.state, [...FRESHWATER_BOARD_STATE_CODES])),
    );
  } else {
    where = and(eq(catalogEntries.kind, 'freshwater_spot'), eq(catalogPlaces.state, chunk.state));
  }

  const rows = await db
    .select({ entry: catalogEntrySelect, place: catalogPlaceSelect })
    .from(catalogEntries)
    .leftJoin(catalogPlaces, eq(catalogEntries.placeId, catalogPlaces.id))
    .where(where);

  const items = rows.map(({ entry, place }) => catalogRowToItem(entry, place));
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