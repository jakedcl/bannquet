import { cache } from 'react';
import { getCatalogBlob } from '@/lib/catalog/blobs';
import { CATALOG_BLOB_KEYS } from '@/lib/catalog/blob-keys';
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

export const stationDirectory = cache(async (): Promise<StationEntry[]> => {
  return getCatalogBlob<StationEntry[]>(CATALOG_BLOB_KEYS.stationDirectory);
});

export async function stationIdForName(name: string): Promise<string | null> {
  const directory = await stationDirectory();
  return directory.find((entry) => entry.name === name)?.id ?? null;
}

export async function findStation(id: string): Promise<StationEntry | null> {
  const wanted = id.toUpperCase();
  const directory = await stationDirectory();
  return directory.find((entry) => entry.id.toUpperCase() === wanted) ?? null;
}