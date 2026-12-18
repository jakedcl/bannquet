import { sql } from 'drizzle-orm';
import { unstable_cache } from 'next/cache';
import { getDb, isDatabaseConfigured } from '@/db';
import type { SaltwaterWireRow } from '@/lib/fishing/saltwater-board-query';

type CatalogSpotRow = {
  name: string;
  href: string;
  slug: string | null;
  tags: string[] | null;
  meta: unknown;
  source_id: string | null;
};

export async function catalogEntriesTableReady(): Promise<boolean> {
  if (!isDatabaseConfigured()) return false;
  try {
    const result = await getDb().execute(
      sql`SELECT to_regclass('public.catalog_entries') IS NOT NULL AS ok`,
    );
    const row = result.rows[0] as { ok?: boolean } | undefined;
    return Boolean(row?.ok);
  } catch {
    return false;
  }
}

async function countSaltwaterSpotCatalogRows(): Promise<number> {
  if (!(await catalogEntriesTableReady())) return 0;
  try {
    const result = await getDb().execute(
      sql`SELECT count(*)::int AS n FROM catalog_entries WHERE kind = 'saltwater_spot'`,
    );
    const row = result.rows[0] as { n?: number } | undefined;
    return row?.n ?? 0;
  } catch {
    return 0;
  }
}

const saltwaterCatalogActive = unstable_cache(
  async () => {
    const n = await countSaltwaterSpotCatalogRows();
    return n > 0;
  },
  ['catalog-saltwater-spots-active-v1'],
  { revalidate: 3600, tags: ['catalog'] },
);

/** True when Postgres has imported saltwater_spot rows (#313). */
export async function saltwaterCatalogSpotPagesActive(): Promise<boolean> {
  return saltwaterCatalogActive();
}

function wireFromCatalogRow(id: string, row: CatalogSpotRow): SaltwaterWireRow | null {
  const wire = (row.meta as { wire?: SaltwaterWireRow } | null)?.wire;
  if (wire && wire.id === id) return wire;
  if (row.source_id !== id && row.slug !== id) return null;
  const meta = row.meta as { lat?: number; lon?: number; stateLabel?: string; kind?: string } | null;
  return {
    id,
    name: row.name,
    stateLabel: wire?.stateLabel ?? meta?.stateLabel ?? '',
    kind: wire?.kind ?? row.tags?.[0] ?? meta?.kind ?? 'Spot',
    lat: wire?.lat ?? (meta?.lat as number),
    lon: wire?.lon ?? (meta?.lon as number),
    status: wire?.status ?? null,
    county: wire?.county ?? null,
    town: wire?.town ?? null,
    tide: wire?.tide ?? null,
    sensor: wire?.sensor ?? null,
    sourceName: wire?.sourceName ?? '',
    sourceHref: wire?.sourceHref ?? '',
    href: row.href,
    external: wire?.external ?? false,
    linkOnly: wire?.linkOnly ?? false,
  };
}

async function readSaltwaterSpotFromCatalog(id: string): Promise<SaltwaterWireRow | null> {
  if (!(await catalogEntriesTableReady())) return null;
  const result = await getDb().execute(sql`
    SELECT name, href, slug, tags, meta, source_id
    FROM catalog_entries
    WHERE kind = 'saltwater_spot' AND source_id = ${id}
    LIMIT 1
  `);
  const row = result.rows[0] as CatalogSpotRow | undefined;
  if (!row) return null;
  return wireFromCatalogRow(id, row);
}

const loadSpotCached = unstable_cache(
  async (id: string) => readSaltwaterSpotFromCatalog(id),
  ['catalog-saltwater-spot-v2'],
  { revalidate: 3600, tags: ['catalog'] },
);

/** Postgres `catalog_entries` row for one GIS spot id (when #313 catalog is seeded). */
export async function loadSaltwaterSpotFromCatalog(id: string): Promise<SaltwaterWireRow | null> {
  return loadSpotCached(id);
}