import { asc } from 'drizzle-orm';
import { cache } from 'react';
import { getCatalogBlob } from '@/lib/catalog/blobs';
import { CATALOG_BLOB_KEYS } from '@/lib/catalog/blob-keys';
import { stationFeedRowToEntry } from '@/lib/catalog/station-feed-rows';
import { wrapCatalogRequestCache } from '@/lib/catalog/wrap-request-cache';
import { catalogStationFeeds } from '@/db/schema';
import { getDb } from '@/db';
import type { StationSource, StationTag } from '@/lib/mountain-weather/stations';

/** Every station that has a page: one entry, one unique id. */
export type StationEntry = {
  id: string;
  source: StationSource;
  name: string;
  tag: StationTag;
  state: string;
  elevationFt: number | null;
  shareId?: string;
  slug?: string;
  resortName?: string;
  coop?: { id: string; network: string };
  road?: { compassId: string; network: string; roadway: string | null; nwsId?: string };
  snowDepthOnly?: boolean;
  nrcs?: { sitenum: number; triplet: string; siteUrl: string };
};

async function readStationDirectory(): Promise<StationEntry[]> {
  try {
    const rows = await getDb()
      .select()
      .from(catalogStationFeeds)
      .orderBy(asc(catalogStationFeeds.id));
    if (rows.length > 0) {
      return rows.map((row) => stationFeedRowToEntry(row));
    }
  } catch {
    // Tests without DATABASE_URL fall through to blob.
  }
  return getCatalogBlob<StationEntry[]>(CATALOG_BLOB_KEYS.stationDirectory);
}

const loadStationDirectoryCrossRequest = wrapCatalogRequestCache(
  'catalog-station-directory-v1',
  readStationDirectory,
  { revalidate: 3600, tags: ['catalog'] },
);

const loadStationDirectoryRequest = cache(loadStationDirectoryCrossRequest);

export const stationDirectory = loadStationDirectoryRequest;

export async function stationIdForName(name: string): Promise<string | null> {
  const directory = await stationDirectory();
  return directory.find((entry) => entry.name === name)?.id ?? null;
}

export async function findStation(id: string): Promise<StationEntry | null> {
  const wanted = id.toUpperCase();
  const directory = await stationDirectory();
  return directory.find((entry) => entry.id.toUpperCase() === wanted) ?? null;
}