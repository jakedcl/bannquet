import { catalogToCommandItemsDeduped } from '@/lib/catalog/tide-command';
import { loadCatalogItems } from '@/lib/catalog/load';
import { primePeakPairingCatalog } from '@/lib/catalog/peak-pairing-catalog.server';
import type { CommandSearchItem } from '@/lib/command-search';

/** Source catalog rows are already cached by shard; do not cache this aggregate again. */
export async function loadCatalogCommandSearchItems(): Promise<CommandSearchItem[]> {
  const [items] = await Promise.all([loadCatalogItems(), primePeakPairingCatalog()]);
  return catalogToCommandItemsDeduped(items);
}
