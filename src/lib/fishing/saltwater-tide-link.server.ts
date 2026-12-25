import { tideStationCatalog } from '@/lib/fishing/tide-station-catalog.server';
import {
  nearestTideWithinFrom,
  type SaltwaterTideLink,
} from '@/lib/fishing/saltwater-tide-link';
import { SALTWATER_NEAR_MI } from '@/lib/fishing/saltwater-place';

export async function nearestTideWithinCatalog(
  lat: number,
  lon: number,
  cutoffMi = SALTWATER_NEAR_MI,
): Promise<SaltwaterTideLink | null> {
  return nearestTideWithinFrom(await tideStationCatalog(), lat, lon, cutoffMi);
}
