import generated from '../../../config/mountain-weather/station-locations.json';
import hand from '../../../config/mountain-weather/station-locations-hand.json';
import { snowDepthStationConfigs } from '@/lib/mountain-weather/snow-depth-stations';
import type { StationLocation } from '@/lib/mountain-weather/station-location-types';

type RawLoc = { lat: number; lon: number; elevationFt: number | null; basis: string; approximate?: boolean };

/** Same station location map written to `catalog_blobs` at import time. */
export function buildStationLocationMap(): Map<string, StationLocation> {
  const map = new Map<string, StationLocation>();
  const add = (id: string, raw: RawLoc) => {
    map.set(id, {
      lat: raw.lat,
      lon: raw.lon,
      elevationFt: raw.elevationFt,
      basis: raw.basis,
      approximate: raw.approximate ?? false,
    });
  };
  for (const [id, raw] of Object.entries(generated.stations as Record<string, RawLoc>)) add(id, raw);
  for (const [id, raw] of Object.entries(hand.stations as Record<string, RawLoc>)) add(id, raw);
  for (const row of snowDepthStationConfigs()) {
    if (map.has(row.stationId)) continue;
    map.set(row.stationId, {
      lat: row.lat,
      lon: row.lon,
      elevationFt: row.elevationFt,
      basis:
        row.source === 'NWS_HYD'
          ? (row.note ?? 'Same pin as MMNV1 (stake coordinates unverified)')
          : 'NOHRSC snow-depth table',
      approximate: row.approximate === true,
    });
  }
  return map;
}