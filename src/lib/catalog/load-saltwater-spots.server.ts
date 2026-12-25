import { eq } from 'drizzle-orm';
import { getDb, isDatabaseConfigured } from '@/db';
import { catalogEntries } from '@/db/schema';
import { CatalogUnavailableError, catalogTablesReady } from '@/lib/catalog/load';
import { assertUnderNextDataCacheLimit } from '@/lib/catalog/cache-limit';
import { wrapCatalogRequestCache } from '@/lib/catalog/wrap-request-cache';
import { catalogWireFromMeta, readSaltwaterSalinityClass } from '@/lib/fishing/saltwater-spot-catalog';
import type { SaltwaterWireRow } from '@/lib/fishing/saltwater-board-query';

async function assertSaltwaterCatalogReady(): Promise<void> {
  if (!isDatabaseConfigured()) {
    throw new CatalogUnavailableError('DATABASE_URL is required for the saltwater catalog.');
  }
  if (!(await catalogTablesReady())) {
    throw new CatalogUnavailableError(
      'Catalog tables are missing. Apply migrations and run catalog:import once.',
    );
  }
}

async function readSaltwaterBoardRowsFromPostgres(): Promise<SaltwaterWireRow[]> {
  await assertSaltwaterCatalogReady();
  const rows = await getDb()
    .select({
      sourceId: catalogEntries.sourceId,
      slug: catalogEntries.slug,
      meta: catalogEntries.meta,
    })
    .from(catalogEntries)
    .where(eq(catalogEntries.kind, 'saltwater_spot'));

  const out: SaltwaterWireRow[] = [];
  const seen = new Set<string>();
  for (const row of rows) {
    if (readSaltwaterSalinityClass(row.meta) !== 'saltwater') continue;
    const id = (row.sourceId ?? row.slug ?? '').trim();
    if (!id || seen.has(id)) continue;
    const wire = catalogWireFromMeta(id, row.meta);
    if (!wire) continue;
    seen.add(id);
    out.push(wire);
  }

  if (out.length === 0) {
    throw new CatalogUnavailableError(
      'catalog saltwater_spot rows have no saltwater wire. Run catalog:refresh-fishing-catalog on this database.',
    );
  }
  out.sort((a, b) => a.name.localeCompare(b.name, 'en', { sensitivity: 'base' }));
  assertUnderNextDataCacheLimit(out, 'catalog-saltwater-board-wire');
  return out;
}

const loadSaltwaterBoardRowsCached = wrapCatalogRequestCache(
  'catalog-saltwater-board-wire-v1',
  readSaltwaterBoardRowsFromPostgres,
  { revalidate: 3600, tags: ['catalog'] },
);

/** Saltwater board rows from catalog wire and stored salinityClass. No GIS fallback. */
export async function loadSaltwaterBoardRowsFromCatalog(): Promise<SaltwaterWireRow[]> {
  return loadSaltwaterBoardRowsCached();
}
