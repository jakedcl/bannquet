import { asc, eq, like } from 'drizzle-orm';
import { cache } from 'react';
import { getDb, isDatabaseConfigured } from '@/db';
import { catalogEntries, catalogPlaces } from '@/db/schema';
import { CatalogUnavailableError } from '@/lib/catalog/load';
import { wrapCatalogRequestCache } from '@/lib/catalog/wrap-request-cache';
import type { CoopsTideStation } from '@/lib/fishing/coops-tide-catalog';
import { tideStationsFromCatalogRows } from '@/lib/fishing/tide-station-catalog';

async function readTideStationsFromPostgres(): Promise<CoopsTideStation[]> {
  if (!isDatabaseConfigured()) {
    throw new CatalogUnavailableError('DATABASE_URL is required for the tide station catalog.');
  }
  const rows = await getDb()
    .select({
      sourceId: catalogEntries.sourceId,
      name: catalogEntries.name,
      lat: catalogPlaces.lat,
      lng: catalogPlaces.lng,
      state: catalogPlaces.state,
      meta: catalogEntries.meta,
    })
    .from(catalogEntries)
    .innerJoin(catalogPlaces, eq(catalogEntries.placeId, catalogPlaces.id))
    .where(like(catalogEntries.id, 'tide_station:coops-%'))
    .orderBy(asc(catalogEntries.sourceId));
  return tideStationsFromCatalogRows(rows);
}

const loadTideStationCatalogCrossRequest = wrapCatalogRequestCache(
  'catalog-tide-stations-v1',
  readTideStationsFromPostgres,
  { revalidate: 3600, tags: ['catalog'] },
);

/** NOAA CO-OPS tide stations from catalog_entries. Cached small-table read. No JSON fallback. */
export const tideStationCatalog = cache(loadTideStationCatalogCrossRequest);
