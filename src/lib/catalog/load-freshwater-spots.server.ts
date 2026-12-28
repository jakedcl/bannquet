import { and, eq, sql } from 'drizzle-orm';
import { getDb, isDatabaseConfigured } from '@/db';
import { catalogEntries, catalogPlaces } from '@/db/schema';
import { CatalogUnavailableError, catalogTablesReady } from '@/lib/catalog/load';
import { assertUnderNextDataCacheLimit } from '@/lib/catalog/cache-limit';
import { wrapCatalogRequestCache } from '@/lib/catalog/wrap-request-cache';
import {
  catalogWireFromFreshwaterMeta,
  dropUnconfirmedMaineStockingPins,
  freshwaterRowFromCatalogWire,
} from '@/lib/fishing/freshwater-catalog-wire';
import type { FreshwaterRow } from '@/lib/fishing/freshwater-rows';

/** Full freshwater wire rows exceed the Next data-cache entry limit in one read. */
const FRESHWATER_WIRE_SHARD_COUNT = 32;

async function assertFreshwaterCatalogReady(): Promise<void> {
  if (!isDatabaseConfigured()) {
    throw new CatalogUnavailableError('DATABASE_URL is required for the freshwater catalog.');
  }
  if (!(await catalogTablesReady())) {
    throw new CatalogUnavailableError(
      'Catalog tables are missing. Apply migrations and run catalog:import once.',
    );
  }
}

async function readFreshwaterSpotShard(bucket: number): Promise<FreshwaterRow[]> {
  await assertFreshwaterCatalogReady();
  const rows = await getDb()
    .select({
      id: catalogEntries.id,
      meta: catalogEntries.meta,
      lat: catalogPlaces.lat,
      lng: catalogPlaces.lng,
    })
    .from(catalogEntries)
    .leftJoin(catalogPlaces, eq(catalogEntries.placeId, catalogPlaces.id))
    .where(
      and(
        eq(catalogEntries.kind, 'freshwater_spot'),
        sql`(hashtext(${catalogEntries.id}::text) & ${FRESHWATER_WIRE_SHARD_COUNT - 1}::integer) = ${bucket}::integer`,
      ),
    );

  const out: FreshwaterRow[] = [];
  for (const row of rows) {
    const wire = catalogWireFromFreshwaterMeta(row.meta);
    if (!wire) continue;
    const hydrated = freshwaterRowFromCatalogWire(wire);
    if (hydrated.lat == null && typeof row.lat === 'number') hydrated.lat = row.lat;
    if (hydrated.lon == null && typeof row.lng === 'number') hydrated.lon = row.lng;
    out.push(hydrated);
  }
  assertUnderNextDataCacheLimit(out, `catalog-freshwater-wire-${bucket}`);
  return out;
}

const freshwaterShardLoaders = Array.from({ length: FRESHWATER_WIRE_SHARD_COUNT }, (_, bucket) =>
  wrapCatalogRequestCache(
    `catalog-freshwater-wire-v1-${bucket}`,
    () => readFreshwaterSpotShard(bucket),
    { revalidate: 3600, tags: ['catalog'] },
  ),
);

async function readFreshwaterSpotRowsFromPostgres(): Promise<FreshwaterRow[]> {
  const parts = await Promise.all(freshwaterShardLoaders.map((load) => load()));
  const out = parts.flat();
  if (out.length === 0) {
    throw new CatalogUnavailableError(
      'catalog freshwater_spot rows have no board wire. Run catalog:refresh-fishing-catalog on this database.',
    );
  }
  return dropUnconfirmedMaineStockingPins(out);
}

/** Freshwater board rows from catalog wire. No GIS or file fallback. */
export async function loadFreshwaterSpotRowsFromCatalog(): Promise<FreshwaterRow[]> {
  return readFreshwaterSpotRowsFromPostgres();
}
