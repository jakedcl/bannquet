import type { catalogEntries, catalogPlaces } from '@/db/schema';
import { freshwaterSpotOpenHref } from '@/lib/catalog/freshwater-spot-href';
import type { CatalogItem, CatalogKind, CatalogWhere } from '@/lib/catalog/types';

type EntryRow = typeof catalogEntries.$inferSelect;
type PlaceRow = typeof catalogPlaces.$inferSelect;

export type CatalogEntrySlice = Pick<
  EntryRow,
  'id' | 'slug' | 'kind' | 'name' | 'href' | 'mapHref' | 'sourceId' | 'tags' | 'meta' | 'searchText'
>;

export type CatalogPlaceSlice = Pick<
  PlaceRow,
  'name' | 'lat' | 'lng' | 'elevationFt' | 'state' | 'region' | 'terrain'
>;

export function catalogRowToItem(entry: CatalogEntrySlice, place: CatalogPlaceSlice | null): CatalogItem {
  return {
    id: entry.id,
    slug: entry.slug,
    kind: entry.kind as CatalogKind,
    name: entry.name,
    region: place?.region ?? entry.meta?.region?.toString() ?? null,
    state: place?.state ?? null,
    lat: place?.lat ?? null,
    lng: place?.lng ?? null,
    elevationFt: place?.elevationFt ?? null,
    tags: entry.tags ?? [],
    href:
      entry.kind === 'freshwater_spot'
        ? freshwaterSpotOpenHref({
            id: entry.id,
            href: entry.href,
            mapHref: entry.mapHref,
            lat: place?.lat ?? null,
            lng: place?.lng ?? null,
          })
        : entry.href,
    mapHref: entry.mapHref,
    sourceId: entry.sourceId,
    where: (place?.terrain as CatalogWhere | null) ?? null,
    meta: (entry.meta as Record<string, unknown>) ?? {},
    searchText: entry.searchText,
  };
}