import { cache } from 'react';
import { getCatalogBlob } from '@/lib/catalog/blobs';
import { CATALOG_BLOB_KEYS } from '@/lib/catalog/blob-keys';

import type { StationLocation } from '@/lib/mountain-weather/station-location-types';

export type { StationLocation } from '@/lib/mountain-weather/station-location-types';

type StationsBlob = {
  stations: Record<string, StationLocation>;
};

const loadLocationMap = cache(async (): Promise<Map<string, StationLocation>> => {
  const blob = await getCatalogBlob<StationsBlob>(CATALOG_BLOB_KEYS.stationLocations);
  return new Map(Object.entries(blob.stations));
});

/** The station's location, or null when nobody publishes one (see {@link stationWithoutLocationReason}). */
export async function stationLocation(id: string): Promise<StationLocation | null> {
  const map = await loadLocationMap();
  return map.get(id) ?? null;
}

/** Why a station has no pin, for the stations that have none. */
export async function stationWithoutLocationReason(id: string): Promise<string | null> {
  const none = await getCatalogBlob<Record<string, string>>(CATALOG_BLOB_KEYS.stationLocationNone);
  return none[id] ?? null;
}

/** Ids of stations that have a location. */
export async function locatedStationIds(): Promise<string[]> {
  const map = await loadLocationMap();
  return [...map.keys()];
}