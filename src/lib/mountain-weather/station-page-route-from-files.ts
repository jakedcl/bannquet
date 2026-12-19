import { isCoopNohrscMergedNohrscStationId, mergedCoopStationId } from '@/lib/mountain-weather/coop-nohrsc-merge';
import { buildStationDirectoryFromConfigs } from '@/lib/mountain-weather/station-directory-build';
import type { StationEntry } from '@/lib/mountain-weather/station-directory';

export function findStationFromConfigs(stationId: string): StationEntry | null {
  const id = stationId.trim();
  if (!id) return null;
  const lower = id.toLowerCase();
  return buildStationDirectoryFromConfigs().find((row) => row.id === id || row.id.toLowerCase() === lower) ?? null;
}

/** Offline resolver for tests and scripts — config directory only, no Postgres blobs. */
export function stationForPageParamFromConfigs(rawId: string): StationEntry | null {
  try {
    const id = decodeURIComponent(rawId).trim();
    if (!id) return null;
    if (isCoopNohrscMergedNohrscStationId(id)) return findStationFromConfigs(mergedCoopStationId(id));
    return findStationFromConfigs(id);
  } catch {
    return null;
  }
}