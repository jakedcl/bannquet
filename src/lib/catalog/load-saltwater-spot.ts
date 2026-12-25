import { sql } from 'drizzle-orm';
import { getDb, isDatabaseConfigured } from '@/db';
import { CatalogUnavailableError, catalogTablesReady } from '@/lib/catalog/load';
import type { SaltwaterWireRow } from '@/lib/fishing/saltwater-board-query';
import {
  catalogSaltwaterSpotMayOpen,
  catalogWireFromMeta,
} from '@/lib/fishing/saltwater-spot-catalog';

type CatalogSpotRow = {
  source_id: string | null;
  slug: string | null;
  meta: unknown;
};

async function assertSaltwaterCatalogReady(): Promise<void> {
  if (!isDatabaseConfigured()) {
    throw new CatalogUnavailableError('DATABASE_URL is required for saltwater spot pages.');
  }
  if (!(await catalogTablesReady())) {
    throw new CatalogUnavailableError(
      'Catalog tables are missing. Apply migrations and run catalog:import once.',
    );
  }
  const result = await getDb().execute(
    sql`SELECT count(*)::int AS n FROM catalog_entries WHERE kind = 'saltwater_spot'`,
  );
  const n = (result.rows[0] as { n?: number } | undefined)?.n ?? 0;
  if (n <= 0) {
    throw new CatalogUnavailableError('catalog saltwater_spot rows are empty. Run catalog:import once.');
  }
}

async function readSaltwaterSpotFromCatalog(id: string): Promise<SaltwaterWireRow | null> {
  await assertSaltwaterCatalogReady();
  const result = await getDb().execute(sql`
    SELECT source_id, slug, meta
    FROM catalog_entries
    WHERE kind = 'saltwater_spot' AND (source_id = ${id} OR slug = ${id})
    LIMIT 1
  `);
  const row = result.rows[0] as CatalogSpotRow | undefined;
  if (!row) return null;
  if (!catalogSaltwaterSpotMayOpen(id, row.meta)) return null;
  const wire = catalogWireFromMeta(id, row.meta);
  if (!wire) {
    throw new CatalogUnavailableError(`catalog saltwater_spot ${id} is missing meta.wire.`);
  }
  return wire;
}

/** Postgres `catalog_entries.meta.wire` for one saltwater spot. No GIS or file fallback. */
export async function loadSaltwaterSpotFromCatalog(id: string): Promise<SaltwaterWireRow | null> {
  return readSaltwaterSpotFromCatalog(id);
}
