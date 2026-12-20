import { catalogEntries, catalogPlaces } from '@/db/schema';

/** Columns loaded for catalog rows — never include generated `search_vector`. */
export const catalogEntrySelect = {
  id: catalogEntries.id,
  placeId: catalogEntries.placeId,
  kind: catalogEntries.kind,
  slug: catalogEntries.slug,
  name: catalogEntries.name,
  href: catalogEntries.href,
  mapHref: catalogEntries.mapHref,
  sourceId: catalogEntries.sourceId,
  tags: catalogEntries.tags,
  meta: catalogEntries.meta,
  searchText: catalogEntries.searchText,
} as const;

export const catalogPlaceSelect = {
  id: catalogPlaces.id,
  name: catalogPlaces.name,
  lat: catalogPlaces.lat,
  lng: catalogPlaces.lng,
  elevationFt: catalogPlaces.elevationFt,
  state: catalogPlaces.state,
  region: catalogPlaces.region,
  terrain: catalogPlaces.terrain,
} as const;

/** Slim select for nearest-station scans (no search text). */
export const catalogNearestEntrySelect = {
  kind: catalogEntries.kind,
  name: catalogEntries.name,
  href: catalogEntries.href,
  meta: catalogEntries.meta,
  lat: catalogPlaces.lat,
  lng: catalogPlaces.lng,
} as const;