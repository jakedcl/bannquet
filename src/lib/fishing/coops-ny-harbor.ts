import { parseBackcountryBbox } from '@/lib/backcountry/parse-bbox';
import stationProducts from '@/lib/fishing/fixtures/ny-harbor/station-products.json';
import { milesBetween } from '@/lib/fishing/tide-stations';
import { coopsStationHref } from '@/lib/fishing/coops-tide-catalog';

export type NyHarborMetProduct = 'wind' | 'air_temperature' | 'air_pressure';

export type NyHarborMetStation = {
  id: string;
  name: string;
  lat: number;
  lon: number;
  products: readonly NyHarborMetProduct[];
  notReported: readonly NyHarborMetProduct[];
};

export type NyHarborWaterLevelStation = {
  id: string;
  name: string;
  lat: number;
  lon: number;
  datum: string;
};

export const NY_HARBOR_MET_STATIONS: readonly NyHarborMetStation[] = stationProducts.metStations.map((row) => ({
  id: row.id,
  name: row.name,
  lat: row.lat,
  lon: row.lon,
  products: row.datagetterProducts as NyHarborMetProduct[],
  notReported: (row.notReportedProducts ?? []) as NyHarborMetProduct[],
}));

export const NY_HARBOR_WATER_LEVEL_STATIONS: readonly NyHarborWaterLevelStation[] =
  stationProducts.waterLevelStations.map((row) => ({
    id: row.id,
    name: row.name,
    lat: row.lat,
    lon: row.lon,
    datum: row.datum,
  }));

/** New York / New Jersey harbor envelope for map layers and saltwater relevance. */
/** Includes Lower Bay tide stations (Sandy Hook) and Upper/Newark harbor met sites. */
export const NY_HARBOR_BOUNDS = [-74.35, 39.85, -73.85, 40.78] as const;

function intersects(
  a: [number, number, number, number],
  b: readonly [number, number, number, number],
): boolean {
  const [aw, as, ae, an] = a;
  const [bw, bs, be, bn] = b;
  return aw < be && ae > bw && as < bn && an > bs;
}

export function fishingNyHarborActiveForBbox(bbox: string): boolean {
  const parsed = parseBackcountryBbox(bbox);
  if (!parsed) return false;
  return intersects(parsed, NY_HARBOR_BOUNDS);
}

/** True when a saltwater place is close enough to show harbor PORTS readings. */
export function harborMeasuredRelevant(lat: number, lon: number, maxMiles = 22): boolean {
  for (const station of [...NY_HARBOR_MET_STATIONS, ...NY_HARBOR_WATER_LEVEL_STATIONS]) {
    if (milesBetween(lat, lon, station) <= maxMiles) return true;
  }
  return false;
}

export function nearestHarborMetStation(lat: number, lon: number): NyHarborMetStation {
  return [...NY_HARBOR_MET_STATIONS].sort(
    (a, b) => milesBetween(lat, lon, a) - milesBetween(lat, lon, b),
  )[0];
}

export function nearestHarborWaterLevelStation(lat: number, lon: number): NyHarborWaterLevelStation {
  return [...NY_HARBOR_WATER_LEVEL_STATIONS].sort(
    (a, b) => milesBetween(lat, lon, a) - milesBetween(lat, lon, b),
  )[0];
}

export function harborStationHref(id: string): string {
  return coopsStationHref(id);
}

export function milesAwayLabel(lat: number, lon: number, station: { lat: number; lon: number }): number | null {
  const miles = milesBetween(lat, lon, station);
  if (miles < 0.5) return null;
  return Math.round(miles * 10) / 10;
}