import { milesBetween } from '@/lib/fishing/saltwater-place';
import { SHORE_SPOTS, type ShoreSpot } from '@/lib/fishing/shore-spots';

const DEFAULT_RADIUS_MI = 12;

export function shoreSpotsNear(
  lat: number,
  lon: number,
  radiusMi = DEFAULT_RADIUS_MI,
  limit = 8,
): ShoreSpot[] {
  return [...SHORE_SPOTS]
    .map((spot) => ({ spot, miles: milesBetween(lat, lon, spot) }))
    .filter((row) => row.miles <= radiusMi)
    .sort((a, b) => a.miles - b.miles || a.spot.name.localeCompare(b.spot.name))
    .slice(0, limit)
    .map((row) => row.spot);
}