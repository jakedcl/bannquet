import catalogJson from '@/lib/fishing/fixtures/coops-ne-tide-catalog.json';
import { parseBackcountryBbox } from '@/lib/backcountry/parse-bbox';

/** Live instruments NOAA lists for a station (CO-OPS metadata lists, see scripts/fishing/add-coops-live-products.mjs). */
export type CoopsLiveProduct = 'water_level' | 'meteorological' | 'water_temperature';

export type CoopsTideStation = {
  id: string;
  name: string;
  lat: number;
  lon: number;
  waterTemp: boolean;
  state: string;
  /** Empty means prediction-only: NOAA publishes tide predictions here but lists no live instrument. */
  live: readonly CoopsLiveProduct[];
};

export const COOPS_NE_TIDE_CATALOG: readonly CoopsTideStation[] = catalogJson.stations as CoopsTideStation[];

const COOPS_STATION_PAGE = 'https://tidesandcurrents.noaa.gov/stationhome.html?id=';

export function coopsStationHref(id: string): string {
  return `${COOPS_STATION_PAGE}${encodeURIComponent(id)}`;
}

export function tideStationsInBbox(bbox: string): CoopsTideStation[] {
  const parsed = parseBackcountryBbox(bbox);
  if (!parsed) return [];
  const [west, south, east, north] = parsed;
  return COOPS_NE_TIDE_CATALOG.filter(
    (station) => station.lon >= west && station.lon <= east && station.lat >= south && station.lat <= north,
  );
}

function gridKey(lat: number, lon: number, cell: number): string {
  return `${Math.floor(lat / cell)}:${Math.floor(lon / cell)}`;
}

/**
 * Prefer water-temperature stations, then thin tide-only stations on a zoom-scaled grid.
 * Hard cap 150 per viewport (Jake, Phase 7).
 */
export function thinTideStationsForZoom(stations: CoopsTideStation[], zoom: number): CoopsTideStation[] {
  const withTemp = stations.filter((s) => s.waterTemp);
  const tideOnly = stations.filter((s) => !s.waterTemp);

  let extras: CoopsTideStation[];
  if (zoom < 10) {
    extras = [];
  } else {
    const cell = zoom < 11 ? 0.22 : zoom < 13 ? 0.12 : 0.07;
    const seen = new Set<string>();
    extras = [];
    const sorted = [...tideOnly].sort((a, b) => a.name.localeCompare(b.name));
    for (const station of sorted) {
      const key = gridKey(station.lat, station.lon, cell);
      if (seen.has(key)) continue;
      seen.add(key);
      extras.push(station);
    }
  }

  const combined = [...withTemp, ...extras];
  return combined.slice(0, 150);
}

/** Stations that receive a live NOAA tide / water-temp read (keep the API bounded). */
export function tideStationsToEnrich(stations: CoopsTideStation[], max = 40): CoopsTideStation[] {
  const withTemp = stations.filter((s) => s.waterTemp);
  const rest = stations.filter((s) => !s.waterTemp);
  const picked = [...withTemp];
  for (const station of rest) {
    if (picked.length >= max) break;
    picked.push(station);
  }
  return picked;
}