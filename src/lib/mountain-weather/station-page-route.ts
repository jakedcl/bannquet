import { findStation, type StationEntry } from '@/lib/mountain-weather/station-directory';

/** Resolve `/weather/stations/<id>`; null means the page should return 404. */
export function stationForPageParam(rawId: string): StationEntry | null {
  let id: string;
  try {
    id = decodeURIComponent(rawId).trim();
  } catch {
    // A stray "%" in a hand-typed link is not a station.
    return null;
  }
  if (!id) return null;
  return findStation(id);
}
