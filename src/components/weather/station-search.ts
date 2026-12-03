import { describeStation } from '@/lib/mountain-weather/stations';
import { stationSourceLink } from '@/lib/mountain-weather/station-links';
import type { ExtremeStation } from '@/lib/weather-extremes';

/** Build the searchable text string for a station row (name, ID, state, type, source, and description). */
export function stationSearchText(station: ExtremeStation): string {
  const source = stationSourceLink(station);
  return `${station.name} ${station.state} ${station.stationId} ${station.tag} ${source.label} ${source.full} ${describeStation(station)}`;
}

/** Return true when a station matches the user's search query (name, ID, state, type, or source). */
export function matchesStationQuery(station: ExtremeStation, query: string): boolean {
  const needle = query.trim().toLowerCase();
  if (!needle) return true;
  return stationSearchText(station).toLowerCase().includes(needle);
}
