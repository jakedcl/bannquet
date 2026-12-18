import { loadCatalogItems } from '@/lib/catalog/load';
import {
  formatNearestStationLine,
  nearestCatalogStationFromItems,
  nearestStationLabel,
  type NearestStationKind,
  type NearestStationMatch,
} from '@/lib/catalog/nearest-station';

export type { NearestStationKind, NearestStationMatch };
export { formatNearestStationLine, nearestStationLabel };

/** Server-only: nearest station from the database catalog. */
export async function nearestCatalogStation(
  kind: NearestStationKind,
  lat: number,
  lng: number,
): Promise<NearestStationMatch | null> {
  const items = await loadCatalogItems();
  return nearestCatalogStationFromItems(items, kind, lat, lng);
}