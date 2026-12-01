import { findStation, type StationEntry } from '@/lib/mountain-weather/station-directory';

/** Resolve `/weather/stations/<id>`; null means the page should return 404. */
export function stationForPageParam(rawId: string): StationEntry | null {
  const id = decodeURIComponent(rawId).trim();
  if (!id) return null;
  return findStation(id);
}