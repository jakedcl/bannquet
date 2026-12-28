import { unstable_cache } from 'next/cache';
import { CATALOG_CACHE_VERSION } from '@/lib/catalog/wrap-request-cache';
import { asc, eq } from 'drizzle-orm';
import { getDb, isDatabaseConfigured } from '@/db';
import { catalogEntries, catalogMountainPeaks, catalogPlaces } from '@/db/schema';
import { catalogEntrySelect, catalogPlaceSelect } from '@/lib/catalog/entry-select';
import type { MountainBrowseRow } from '@/lib/mountains-browse';
import { placeStateName } from '@/lib/places-regions';
import { placeHref } from '@/lib/mountain-weather/slugs';
import { catalogUsesDirectPostgresReads, memoCatalogDirectRead } from '@/lib/catalog/direct-postgres';
import { CatalogUnavailableError, catalogTablesReady } from '@/lib/catalog/load';

async function readMountainBrowseRows(): Promise<MountainBrowseRow[]> {
  if (!isDatabaseConfigured()) throw new CatalogUnavailableError('DATABASE_URL is required for the Mountains index.');
  if (!(await catalogTablesReady())) {
    throw new CatalogUnavailableError('Catalog tables are missing. Apply migrations and run catalog:import once.');
  }
  const mountains = await getDb()
    .select({ entry: catalogEntrySelect, place: catalogPlaceSelect })
    .from(catalogEntries)
    .innerJoin(catalogPlaces, eq(catalogEntries.placeId, catalogPlaces.id))
    .where(eq(catalogEntries.kind, 'mountain'))
    .orderBy(asc(catalogPlaces.name));

  const peaks = await getDb().select().from(catalogMountainPeaks);
  const peaksByMountain = new Map<string, typeof peaks>();
  for (const row of peaks) {
    const list = peaksByMountain.get(row.mountainPlaceId) ?? [];
    list.push(row);
    peaksByMountain.set(row.mountainPlaceId, list);
  }

  const out: MountainBrowseRow[] = [];
  for (const { entry, place } of mountains) {
    const peakRows = peaksByMountain.get(place.id) ?? [];
    const peakSlugs = peakRows.map((p) => p.peakSlug);
    const lists = peakRows.map((p) => p.listShort);
    const placeHrefVal = entry.href.startsWith('/places/') ? entry.href : entry.slug ? placeHref(entry.slug) : null;
    const peakSlug = peakSlugs[0];
    const detailHref = placeHrefVal ?? (peakSlug ? `/peaks/${peakSlug}` : entry.href);
  const state = (place.state ?? 'ny').toLowerCase();
    out.push({
      id: place.id,
      name: place.name,
      lat: place.lat ?? 0,
      lng: place.lng ?? 0,
      elevationFt: place.elevationFt,
      state,
      stateName: placeStateName(state),
      sectionTitle: place.region,
      lists,
      placeHref: placeHrefVal,
      detailHref,
      peakSlugs,
      isBase: Boolean((entry.meta as { isBase?: boolean } | null)?.isBase),
    });
  }
  return out;
}

const loadMountainsCached = unstable_cache(readMountainBrowseRows, ['catalog-mountains-v1', CATALOG_CACHE_VERSION], {
  revalidate: 3600,
  tags: ['catalog', 'mountains-directory'],
});

export async function loadMountainBrowseRowsFromCatalog(): Promise<MountainBrowseRow[]> {
  if (catalogUsesDirectPostgresReads()) {
    return memoCatalogDirectRead('catalog-mountains', readMountainBrowseRows);
  }
  return loadMountainsCached();
}