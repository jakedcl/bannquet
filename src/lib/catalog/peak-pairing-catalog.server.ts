import { getDb, isDatabaseConfigured } from '@/db';
import { catalogPeakPairs } from '@/db/schema';
import { CatalogUnavailableError, catalogTablesReady } from '@/lib/catalog/load';
import { wrapCatalogRequestCache } from '@/lib/catalog/wrap-request-cache';
import { loadChallenges } from '@/lib/challenges';
import { loadChallengeListShortsByPlaceId } from '@/lib/maps/challenge-peaks-catalog.server';
import { setPeakPairingCatalog, type PeakPairingCatalog } from '@/lib/catalog/paired-peak-command';

async function requireCatalog(): Promise<void> {
  if (!isDatabaseConfigured()) {
    throw new CatalogUnavailableError('DATABASE_URL is required for search peak pairing.');
  }
  if (!(await catalogTablesReady())) {
    throw new CatalogUnavailableError('Catalog tables are missing. Apply migrations and run catalog:import once.');
  }
}

async function readPeakPairingCatalog(): Promise<PeakPairingCatalog> {
  await requireCatalog();
  const [pairs, challenges, listShortsByPlaceId] = await Promise.all([
    getDb().select().from(catalogPeakPairs),
    loadChallenges(),
    loadChallengeListShortsByPlaceId(),
  ]);
  if (pairs.length === 0) {
    throw new CatalogUnavailableError('catalog_peak_pairs is empty. Run catalog:import once.');
  }
  if (challenges.length === 0) {
    throw new CatalogUnavailableError('challenge_lists catalog is empty. Run catalog:import once.');
  }
  return {
    peakToPlace: Object.fromEntries(pairs.map((row) => [row.peakSlug, row.placeId])),
    listShortById: Object.fromEntries(challenges.map((challenge) => [challenge.id, challenge.short])),
    listShortsByPlaceId,
  };
}

const loadPeakPairingCatalogCached = wrapCatalogRequestCache(
  'catalog-peak-pairing-v1',
  readPeakPairingCatalog,
  { revalidate: 3600, tags: ['catalog', 'site-search'] },
);

/** Peak pairs, list shorts, and place list badges from Postgres. */
export async function loadPeakPairingCatalog(): Promise<PeakPairingCatalog> {
  return loadPeakPairingCatalogCached();
}

export async function primePeakPairingCatalog(): Promise<void> {
  setPeakPairingCatalog(await loadPeakPairingCatalog());
}
