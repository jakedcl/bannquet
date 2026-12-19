import { isCoopNohrscMergedNohrscStationId, mergedCoopStationId } from '@/lib/mountain-weather/coop-nohrsc-merge';
import { findStation, type StationEntry } from '@/lib/mountain-weather/station-directory';

/** Resolve `/weather/stations/<id>`; null means the page should return 404. */
export async function stationForPageParam(rawId: string): Promise<StationEntry | null> {
  let id: string;
  try {
    id = decodeURIComponent(rawId).trim();
  } catch {
    // A stray "%" in a hand-typed link is not a station.
    return null;
  }
  if (!id) return null;
  if (isCoopNohrscMergedNohrscStationId(id)) return findStation(mergedCoopStationId(id));
  return findStation(id);
}
