import { and, eq } from 'drizzle-orm';
import { unstable_cache } from 'next/cache';
import { getDb, isDatabaseConfigured } from '@/db';
import { catalogEntries } from '@/db/schema';
import type { SaltwaterWireRow } from '@/lib/fishing/saltwater-board-query';
import { CatalogUnavailableError, catalogTablesReady } from '@/lib/catalog/load';

async function readSaltwaterSpotById(id: string): Promise<SaltwaterWireRow | null> {
  if (!isDatabaseConfigured() || !(await catalogTablesReady())) {
    throw new CatalogUnavailableError('Catalog is required for saltwater spot pages.');
  }
  const [row] = await getDb()
    .select()
    .from(catalogEntries)
    .where(and(eq(catalogEntries.kind, 'saltwater_spot'), eq(catalogEntries.sourceId, id)))
    .limit(1);
  if (!row) return null;
  const wire = (row.meta as { wire?: SaltwaterWireRow }).wire;
  if (wire && wire.id === id) return wire;
  if (row.slug !== id) return null;
  const meta = row.meta as { lat?: number; lon?: number };
  return {
    id,
    name: row.name,
    stateLabel: wire?.stateLabel ?? row.tags[0] ?? '',
    kind: wire?.kind ?? row.tags[0] ?? 'Spot',
    lat: wire?.lat ?? (meta.lat as number),
    lon: wire?.lon ?? (meta.lon as number),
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

const loadSpotCached = unstable_cache(
  async (id: string) => readSaltwaterSpotById(id),
  ['catalog-saltwater-spot-v1'],
  { revalidate: 3600, tags: ['catalog'] },
);

export async function loadSaltwaterSpotFromCatalog(id: string): Promise<SaltwaterWireRow | null> {
  return loadSpotCached(id);
}