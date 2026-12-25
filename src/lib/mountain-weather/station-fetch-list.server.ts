import { asc } from 'drizzle-orm';
import { cache } from 'react';
import { getDb, isDatabaseConfigured } from '@/db';
import { catalogStationFeeds } from '@/db/schema';
import { CatalogUnavailableError } from '@/lib/catalog/load';
import { stationFeedRowToEntry } from '@/lib/catalog/station-feed-rows';
import { wrapCatalogRequestCache } from '@/lib/catalog/wrap-request-cache';
import type { StationEntry } from '@/lib/mountain-weather/station-directory';
import { stationFetchListFromEntries, type StationFetchList } from '@/lib/mountain-weather/station-fetch-list';

async function readStationFeedsFromPostgres(): Promise<StationEntry[]> {
  if (!isDatabaseConfigured()) {
    throw new CatalogUnavailableError('DATABASE_URL is required for the Stations fetch list.');
  }
  const rows = await getDb().select().from(catalogStationFeeds).orderBy(asc(catalogStationFeeds.id));
  if (rows.length === 0) {
    throw new CatalogUnavailableError(
      'catalog_station_feeds is empty. Run catalog import once on this database before deploy.',
    );
  }
  return rows.map((row) => stationFeedRowToEntry(row));
}

const loadStationFeedsCrossRequest = wrapCatalogRequestCache(
  'catalog-station-feeds-v1',
  readStationFeedsFromPostgres,
  { revalidate: 3600, tags: ['catalog'] },
);

/** Catalog station feeds for the live Stations load. Cached small-table read. */
export const stationFeedCatalog = cache(loadStationFeedsCrossRequest);

/** Which stations the live Stations load asks for, from catalog_station_feeds. */
export async function stationFetchList(): Promise<StationFetchList> {
  return stationFetchListFromEntries(await stationFeedCatalog());
}
