import { eq } from 'drizzle-orm';
import { getDb, isDatabaseConfigured } from '@/db';
import { catalogEntries, catalogPlaces } from '@/db/schema';
import { catalogEntrySelect, catalogPlaceSelect } from '@/lib/catalog/entry-select';
import { catalogRowToItem } from '@/lib/catalog/entry-row';
import { CatalogUnavailableError } from '@/lib/catalog/load';
import type { CatalogItem } from '@/lib/catalog/types';

/** One catalog row by id (no full-catalog scan). */
export async function loadCatalogItemById(id: string): Promise<CatalogItem | null> {
  if (!isDatabaseConfigured()) return null;
  const rows = await getDb()
    .select({ entry: catalogEntrySelect, place: catalogPlaceSelect })
    .from(catalogEntries)
    .leftJoin(catalogPlaces, eq(catalogEntries.placeId, catalogPlaces.id))
    .where(eq(catalogEntries.id, id))
    .limit(1);
  const row = rows[0];
  if (!row) return null;
  return catalogRowToItem(row.entry, row.place);
}

export async function requireCatalogItemById(id: string): Promise<CatalogItem> {
  const item = await loadCatalogItemById(id);
  if (!item) {
    throw new CatalogUnavailableError(`Catalog entry "${id}" was not found.`);
  }
  return item;
}