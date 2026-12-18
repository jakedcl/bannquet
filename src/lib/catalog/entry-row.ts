import type { catalogEntries, catalogPlaces } from '@/db/schema';
import type { CatalogItem, CatalogWhere } from '@/lib/catalog/types';

type EntryRow = typeof catalogEntries.$inferSelect;
type PlaceRow = typeof catalogPlaces.$inferSelect;

export function catalogRowToItem(entry: EntryRow, place: PlaceRow | null): CatalogItem {
  return {
    id: entry.id,
    slug: entry.slug,
    kind: entry.kind as CatalogItem['kind'],
    name: entry.name,
    region: place?.region ?? entry.meta?.region?.toString() ?? null,
    state: place?.state ?? null,
    lat: place?.lat ?? null,
    lng: place?.lng ?? null,
    elevationFt: place?.elevationFt ?? null,
    tags: entry.tags ?? [],
    href: entry.href,
    mapHref: entry.mapHref,
    sourceId: entry.sourceId,
    where: (place?.terrain as CatalogWhere | null) ?? null,
    meta: (entry.meta as Record<string, unknown>) ?? {},
    searchText: entry.searchText,
  };
}