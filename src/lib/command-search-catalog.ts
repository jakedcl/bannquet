import { catalogToCommandItemsDeduped } from '@/lib/catalog/tide-command';
import { loadCatalogItems } from '@/lib/catalog/load';
import type { CommandSearchItem } from '@/lib/command-search';

/** Source catalog rows are already cached by shard; do not cache this aggregate again. */
export async function loadCatalogCommandSearchItems(): Promise<CommandSearchItem[]> {
  return catalogToCommandItemsDeduped(await loadCatalogItems());
}
