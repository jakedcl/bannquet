import { unstable_cache } from 'next/cache';
import { CATALOG_CACHE_VERSION } from '@/lib/catalog/wrap-request-cache';
import { asc, eq } from 'drizzle-orm';
import { getDb } from '@/db';
import { catalogPlaces, catalogPoi } from '@/db/schema';
import type { PoiBrowseRow } from '@/lib/poi-browse-data';
import type { PlaceKind } from '@/lib/places-directory';
import { CatalogUnavailableError, catalogTablesReady } from '@/lib/catalog/load';
import { catalogUsesDirectPostgresReads, memoCatalogDirectRead } from '@/lib/catalog/direct-postgres';
import { isDatabaseConfigured } from '@/db';

async function readPoiRows(): Promise<PoiBrowseRow[]> {
  if (!isDatabaseConfigured()) throw new CatalogUnavailableError('DATABASE_URL is required for Points of Interest.');
  if (!(await catalogTablesReady())) {
    throw new CatalogUnavailableError('Catalog tables are missing. Apply migrations and run catalog:import once.');
  }
  const rows = await getDb()
    .select({ poi: catalogPoi, place: catalogPlaces })
    .from(catalogPoi)
    .innerJoin(catalogPlaces, eq(catalogPoi.placeId, catalogPlaces.id))
    .orderBy(asc(catalogPlaces.name));
  return rows.map(({ poi, place }) => ({
    id: poi.placeId,
    kind: poi.kind as PlaceKind,
    name: poi.displayName ?? place.name,
    href: poi.href,
    state: poi.state,
    stateName: poi.stateName,
    sectionId: poi.sectionId,
    sectionTitle: poi.sectionTitle,
    elevationFt: place.elevationFt,
    isBase: poi.isBase,
    lat: place.lat ?? 0,
    lng: place.lng ?? 0,
    tempF: null,
    wind: null,
    lists: poi.lists,
    peakHref: poi.peakHref,
    alert: null,
    snow: null,
    hasForecast: poi.hasForecast,
  }));
}

const loadPoiCached = unstable_cache(readPoiRows, ['catalog-poi-v1', CATALOG_CACHE_VERSION], {
  revalidate: 3600,
  tags: ['catalog', 'poi-directory'],
});

export async function loadPoiBrowseRows(): Promise<PoiBrowseRow[]> {
  if (catalogUsesDirectPostgresReads()) {
    return memoCatalogDirectRead('catalog-poi', readPoiRows);
  }
  return loadPoiCached();
}