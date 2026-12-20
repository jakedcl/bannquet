import { nearestCatalogStationFromDb } from '@/lib/catalog/load-nearest-points';
import { nearestWeatherStationFromDirectory } from '@/lib/catalog/nearest-weather-directory';
import {
  formatNearestStationLine,
  nearestStationLabel,
  type NearestStationKind,
  type NearestStationMatch,
} from '@/lib/catalog/nearest-station';

export type { NearestStationKind, NearestStationMatch };
export { formatNearestStationLine, nearestStationLabel };

/** Server-only: nearest station without loading the full catalog. */
export async function nearestCatalogStation(
  kind: NearestStationKind,
  lat: number,
  lng: number,
): Promise<NearestStationMatch | null> {
  if (kind === 'weather') {
    return nearestWeatherStationFromDirectory(lat, lng);
  }
  return nearestCatalogStationFromDb(kind, lat, lng);
}