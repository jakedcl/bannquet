import { buildCatalogSeed } from '@/lib/catalog/build-seed';
import type { CatalogItem } from '@/lib/catalog/types';

/** Offline catalog rows for unit tests only (production uses Postgres). */
export function buildCatalogMemory(): CatalogItem[] {
  return buildCatalogSeed().entries.map(({ placeId: _placeId, ...item }) => item);
}