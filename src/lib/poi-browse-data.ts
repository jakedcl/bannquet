import { buildCatalogSeed } from '@/lib/catalog/build-seed';
import type { UnifiedPlaceRow } from '@/lib/places-directory';
import type { PlaceKind } from '@/lib/places-directory';

export type PoiBrowseRow = UnifiedPlaceRow;

/** Config/seed preview of POI rows for tests and `catalog:sync` validation. */
export function buildPoiBrowseRowsFromSeed(): PoiBrowseRow[] {
  const seed = buildCatalogSeed();
  const placeById = new Map(seed.places.map((place) => [place.id, place]));
  return seed.poi.map((row) => {
    const place = placeById.get(row.placeId);
    return {
      id: row.placeId,
      kind: row.kind,
      name: row.displayName ?? place?.name ?? row.placeId,
      href: row.href,
      state: row.state,
      stateName: row.stateName,
      sectionId: row.sectionId,
      sectionTitle: row.sectionTitle,
      elevationFt: place?.elevationFt ?? null,
      isBase: row.isBase,
      lat: place?.lat ?? 0,
      lng: place?.lng ?? 0,
      tempF: null,
      wind: null,
      lists: row.lists,
      peakHref: row.peakHref,
      alert: null,
      snow: null,
      hasForecast: row.hasForecast,
    };
  });
}

export function countPoiByKind(rows: PoiBrowseRow[]): Record<PlaceKind, number> {
  const counts: Record<PlaceKind, number> = { mountain: 0, freshwater: 0, saltwater: 0 };
  for (const row of rows) counts[row.kind] += 1;
  return counts;
}