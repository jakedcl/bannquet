import { unstable_cache } from 'next/cache';
import { CATALOG_CACHE_VERSION } from '@/lib/catalog/wrap-request-cache';
import { eq } from 'drizzle-orm';
import { getDb, isDatabaseConfigured } from '@/db';
import { catalogEntries, catalogMountainPeaks, catalogPeakPairs, catalogPlaces } from '@/db/schema';
import { catalogUsesDirectPostgresReads, memoCatalogDirectRead } from '@/lib/catalog/direct-postgres';
import { CatalogUnavailableError, catalogTablesReady } from '@/lib/catalog/load';
import { loadChallenges } from '@/lib/challenges';

export type ChallengePeakCatalogRow = {
  slug: string;
  name: string;
  lat: number;
  lng: number;
  elevationFt: number | null;
  listId: string;
  listShort: string;
  listName: string;
  placeId: string;
};

async function requireCatalog(): Promise<void> {
  if (!isDatabaseConfigured()) {
    throw new CatalogUnavailableError('DATABASE_URL is required for challenge peaks.');
  }
  if (!(await catalogTablesReady())) {
    throw new CatalogUnavailableError('Catalog tables are missing. Apply migrations and run catalog:import once.');
  }
}

async function readChallengePeakRows(): Promise<ChallengePeakCatalogRow[]> {
  await requireCatalog();
  const db = getDb();
  const [peakEntries, mountainPeaks, pairs, lists] = await Promise.all([
    db
      .select({
        slug: catalogEntries.slug,
        name: catalogEntries.name,
        lat: catalogPlaces.lat,
        lng: catalogPlaces.lng,
        elevationFt: catalogPlaces.elevationFt,
      })
      .from(catalogEntries)
      .innerJoin(catalogPlaces, eq(catalogEntries.placeId, catalogPlaces.id))
      .where(eq(catalogEntries.kind, 'peak')),
    db.select().from(catalogMountainPeaks),
    db.select().from(catalogPeakPairs),
    loadChallenges(),
  ]);

  if (peakEntries.length === 0 || mountainPeaks.length === 0) {
    throw new CatalogUnavailableError('Challenge peak catalog rows are missing. Run catalog:import once.');
  }

  const entryBySlug = new Map(
    peakEntries.flatMap((row) => (row.slug ? [[row.slug, row] as const] : [])),
  );
  const mountainPeakBySlug = new Map(mountainPeaks.map((row) => [row.peakSlug, row]));
  const pairBySlug = new Map(pairs.map((row) => [row.peakSlug, row.placeId]));

  const orderedSlugs = lists.flatMap((challenge) => challenge.peaks.map((peak) => peak.slug));
  const seen = new Set<string>();
  const rows: ChallengePeakCatalogRow[] = [];

  for (const slug of orderedSlugs) {
    if (seen.has(slug)) continue;
    seen.add(slug);
    const entry = entryBySlug.get(slug);
    const mountainPeak = mountainPeakBySlug.get(slug);
    if (!entry || !mountainPeak) {
      throw new CatalogUnavailableError(`Challenge peak "${slug}" is missing from the catalog.`);
    }
    if (typeof entry.lat !== 'number' || typeof entry.lng !== 'number') {
      throw new CatalogUnavailableError(`Challenge peak "${slug}" has no catalog coordinates.`);
    }
    rows.push({
      slug,
      name: entry.name,
      lat: entry.lat,
      lng: entry.lng,
      elevationFt: entry.elevationFt,
      listId: mountainPeak.listId,
      listShort: mountainPeak.listShort,
      listName: mountainPeak.listName,
      placeId: pairBySlug.get(slug) ?? '',
    });
  }

  for (const entry of peakEntries) {
    if (!entry.slug || seen.has(entry.slug)) continue;
    const mountainPeak = mountainPeakBySlug.get(entry.slug);
    if (!mountainPeak) continue;
    if (typeof entry.lat !== 'number' || typeof entry.lng !== 'number') {
      throw new CatalogUnavailableError(`Challenge peak "${entry.slug}" has no catalog coordinates.`);
    }
    rows.push({
      slug: entry.slug,
      name: entry.name,
      lat: entry.lat,
      lng: entry.lng,
      elevationFt: entry.elevationFt,
      listId: mountainPeak.listId,
      listShort: mountainPeak.listShort,
      listName: mountainPeak.listName,
      placeId: pairBySlug.get(entry.slug) ?? '',
    });
  }

  return rows;
}

async function readChallengeListShortsByPlaceId(): Promise<Record<string, string[]>> {
  await requireCatalog();
  const rows = await getDb().select().from(catalogMountainPeaks);
  if (rows.length === 0) {
    throw new CatalogUnavailableError('catalog_mountain_peaks is empty. Run catalog:import once.');
  }
  const byPlace = new Map<string, string[]>();
  for (const row of rows) {
    const shorts = byPlace.get(row.mountainPlaceId) ?? [];
    if (row.listShort && !shorts.includes(row.listShort)) shorts.push(row.listShort);
    byPlace.set(row.mountainPlaceId, shorts);
  }
  return Object.fromEntries(byPlace);
}

const loadChallengePeakRowsCached = unstable_cache(readChallengePeakRows, ['catalog-challenge-peaks-v1', CATALOG_CACHE_VERSION], {
  revalidate: 3600,
  tags: ['catalog'],
});

const loadChallengeListShortsCached = unstable_cache(
  readChallengeListShortsByPlaceId,
  ['catalog-challenge-peak-shorts-v1', CATALOG_CACHE_VERSION],
  { revalidate: 3600, tags: ['catalog'] },
);

/** Challenge-list summits from peak entries, `catalog_mountain_peaks`, and `catalog_peak_pairs`. */
export async function loadChallengePeakCatalogRows(): Promise<ChallengePeakCatalogRow[]> {
  if (catalogUsesDirectPostgresReads()) {
    return memoCatalogDirectRead('catalog-challenge-peaks', readChallengePeakRows);
  }
  return loadChallengePeakRowsCached();
}

/** List shorts keyed by mountain place id, from `catalog_mountain_peaks`. */
export async function loadChallengeListShortsByPlaceId(): Promise<Record<string, string[]>> {
  if (catalogUsesDirectPostgresReads()) {
    return memoCatalogDirectRead('catalog-challenge-peak-shorts', readChallengeListShortsByPlaceId);
  }
  return loadChallengeListShortsCached();
}
