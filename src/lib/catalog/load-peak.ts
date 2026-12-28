import { and, eq } from 'drizzle-orm';
import { CATALOG_CACHE_VERSION } from '@/lib/catalog/wrap-request-cache';
import { unstable_cache } from 'next/cache';
import { getDb, isDatabaseConfigured } from '@/db';
import { catalogEntries, catalogPlaces } from '@/db/schema';
import { catalogEntrySelect, catalogPlaceSelect } from '@/lib/catalog/entry-select';
import type { ChallengePeak } from '@/lib/challenges/validate';
import { CatalogUnavailableError, catalogTablesReady } from '@/lib/catalog/load';

export type CatalogPeak = ChallengePeak & { listId: string };

async function readPeakBySlug(slug: string): Promise<CatalogPeak | null> {
  if (!isDatabaseConfigured() || !(await catalogTablesReady())) {
    throw new CatalogUnavailableError('Catalog is required for peak pages.');
  }
  const [row] = await getDb()
    .select({ entry: catalogEntrySelect, place: catalogPlaceSelect })
    .from(catalogEntries)
    .leftJoin(catalogPlaces, eq(catalogEntries.placeId, catalogPlaces.id))
    .where(and(eq(catalogEntries.kind, 'peak'), eq(catalogEntries.slug, slug)))
    .limit(1);
  if (!row?.entry) return null;
  const listId = row.entry.tags[0] ?? '';
  const lat = row.place?.lat ?? (row.entry.meta as { lat?: number }).lat;
  const lng = row.place?.lng ?? (row.entry.meta as { lng?: number }).lng;
  if (typeof lat !== 'number' || typeof lng !== 'number') return null;
  const meta = row.entry.meta as { winter?: boolean; note?: string };
  return {
    slug,
    name: row.entry.name,
    elevationFt: row.place?.elevationFt ?? 0,
    lat,
    lng,
    listId,
    ...(meta.winter ? { winter: true } : {}),
    ...(meta.note ? { note: meta.note } : {}),
  };
}

const loadPeakCached = unstable_cache(
  async (slug: string) => readPeakBySlug(slug),
  ['catalog-peak-by-slug-v1', CATALOG_CACHE_VERSION],
  { revalidate: 3600, tags: ['catalog'] },
);

export async function loadCatalogPeakBySlug(slug: string): Promise<CatalogPeak | null> {
  return loadPeakCached(slug);
}