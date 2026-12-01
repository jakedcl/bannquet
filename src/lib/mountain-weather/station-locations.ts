import generated from '../../../config/mountain-weather/station-locations.json';
import hand from '../../../config/mountain-weather/station-locations-hand.json';
import { snowDepthStationConfigs } from '@/lib/mountain-weather/snow-depth-stations';

/**
 * Where a station is. Each location is as the station's own operator or relay publishes it (`basis`);
 * none is calculated. `approximate` marks the few placed by hand because the operator gives no coordinates.
 */
export type StationLocation = {
  lat: number;
  lon: number;
  /** Null when the feed has none, or when it disagrees with the vetted elevation (then the directory's is used). */
  elevationFt: number | null;
  basis: string;
  approximate: boolean;
};

type Raw = { lat: number; lon: number; elevationFt: number | null; basis: string; approximate?: boolean };

const LOCATIONS = new Map<string, StationLocation>();
for (const [id, raw] of Object.entries({ ...generated.stations, ...hand.stations } as Record<string, Raw>)) {
  LOCATIONS.set(id, { lat: raw.lat, lon: raw.lon, elevationFt: raw.elevationFt, basis: raw.basis, approximate: raw.approximate === true });
}
for (const row of snowDepthStationConfigs()) {
  if (LOCATIONS.has(row.stationId)) continue;
  LOCATIONS.set(row.stationId, {
    lat: row.lat,
    lon: row.lon,
    elevationFt: row.elevationFt,
    basis: row.source === 'NWS_HYD' ? row.note ?? 'Same pin as MMNV1 (stake coordinates unverified)' : 'NOHRSC snow-depth table',
    approximate: row.approximate === true,
  });
}

/** The station's location, or null when nobody publishes one (see {@link stationWithoutLocationReason}). */
export function stationLocation(id: string): StationLocation | null {
  return LOCATIONS.get(id) ?? null;
}

/** Why a station has no pin, for the stations that have none. */
export function stationWithoutLocationReason(id: string): string | null {
  return (hand.none as Record<string, string>)[id] ?? null;
}

/** Ids of stations that have a location. */
export function locatedStationIds(): string[] {
  return [...LOCATIONS.keys()];
}
