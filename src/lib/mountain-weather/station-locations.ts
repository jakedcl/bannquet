import { eq, isNotNull } from 'drizzle-orm';
import { cache } from 'react';
import { getCatalogBlob } from '@/lib/catalog/blobs';
import { CATALOG_BLOB_KEYS } from '@/lib/catalog/blob-keys';
import { wrapCatalogRequestCache } from '@/lib/catalog/wrap-request-cache';
import { catalogStationLocations } from '@/db/schema';
import { getDb } from '@/db';

import type { StationLocation } from '@/lib/mountain-weather/station-location-types';

export type { StationLocation } from '@/lib/mountain-weather/station-location-types';

type StationsBlob = {
  stations: Record<string, StationLocation>;
};

async function readStationLocationMap(): Promise<Map<string, StationLocation>> {
  try {
    const rows = await getDb()
      .select({
        id: catalogStationLocations.id,
        lat: catalogStationLocations.lat,
        lng: catalogStationLocations.lng,
        elevationFt: catalogStationLocations.elevationFt,
        basis: catalogStationLocations.basis,
        approximate: catalogStationLocations.approximate,
      })
      .from(catalogStationLocations)
      .where(isNotNull(catalogStationLocations.lat));
    if (rows.length > 0) {
      const map = new Map<string, StationLocation>();
      for (const row of rows) {
        if (row.lat == null || row.lng == null) continue;
        map.set(row.id, {
          lat: row.lat,
          lon: row.lng,
          elevationFt: row.elevationFt,
          basis: row.basis ?? '',
          approximate: row.approximate === true,
        });
      }
      return map;
    }
  } catch {
    // Tests without DATABASE_URL fall through to blob.
  }
  const blob = await getCatalogBlob<StationsBlob>(CATALOG_BLOB_KEYS.stationLocations);
  return new Map(Object.entries(blob.stations));
}

const loadLocationMapCrossRequest = wrapCatalogRequestCache(
  'catalog-station-locations-v2',
  async () => [...(await readStationLocationMap()).entries()],
  { revalidate: 3600, tags: ['catalog'] },
);

/** Per-request dedupe on top of cross-request cache. */
// The Data Cache JSON round-trip would turn a Map into an empty object.
const loadLocationMapRequest = cache(async () => new Map(await loadLocationMapCrossRequest()));

/** Full station location map (~53 KB), cached across requests. */
export async function loadStationLocationMap(): Promise<Map<string, StationLocation>> {
  return loadLocationMapRequest();
}

/** The station's location, or null when nobody publishes one (see {@link stationWithoutLocationReason}). */
export async function stationLocation(id: string): Promise<StationLocation | null> {
  const map = await loadLocationMapRequest();
  return map.get(id) ?? null;
}

/** Why a station has no pin, for the stations that have none. */
export async function stationWithoutLocationReason(id: string): Promise<string | null> {
  try {
    const row = await getDb()
      .select({ reason: catalogStationLocations.noLocationReason })
      .from(catalogStationLocations)
      .where(eq(catalogStationLocations.id, id))
      .limit(1);
    if (row[0]?.reason) return row[0].reason;
  } catch {
    // fall through
  }
  const none = await getCatalogBlob<Record<string, string>>(CATALOG_BLOB_KEYS.stationLocationNone);
  return none[id] ?? null;
}

/** Ids of stations that have a location. */
export async function locatedStationIds(): Promise<string[]> {
  const map = await loadLocationMapRequest();
  return [...map.keys()];
}