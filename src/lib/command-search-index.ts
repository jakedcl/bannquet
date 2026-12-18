import { unstable_cache } from 'next/cache';
import type { CommandSearchItem } from '@/lib/command-search';
import { catalogToCommandItemsDeduped } from '@/lib/catalog/tide-command';
import { loadCatalogItems } from '@/lib/catalog/load';
import { hubRowToCommand } from '@/lib/command-search-static';
import { loadCommandSearchDynamicItems } from '@/lib/command-search-dynamic';
import { loadBackcountryHubSearchItems } from '@/lib/maps/map-hub-backcountry-index';

export { hubRowToCommand };

function mergeCommandSearchItems(staticItems: CommandSearchItem[], dynamicItems: CommandSearchItem[]): CommandSearchItem[] {
  const byKey = new Map<string, CommandSearchItem>();
  const add = (item: CommandSearchItem) => {
    const key = `${item.category}:${item.href}`;
    if (!byKey.has(key)) byKey.set(key, item);
  };
  for (const item of staticItems) add(item);
  for (const item of dynamicItems) add(item);
  return [...byKey.values()];
}

async function buildCommandSearchIndex(): Promise<CommandSearchItem[]> {
  const catalog = await loadCatalogItems();
  const staticItems = catalogToCommandItemsDeduped(catalog);
  const [dynamicItems, backcountry] = await Promise.all([
    loadCommandSearchDynamicItems(),
    loadBackcountryHubSearchItems()
      .then((rows) => rows.flatMap((row) => {
        const item = hubRowToCommand(row);
        return item ? [item] : [];
      }))
      .catch((error) => {
        console.error('Command search backcountry index failed', error);
        return [] as CommandSearchItem[];
      }),
  ]);
  return mergeCommandSearchItems(mergeCommandSearchItems(staticItems, dynamicItems), backcountry);
}

export { buildCommandSearchIndex };

export const loadCommandSearchIndex = unstable_cache(buildCommandSearchIndex, ['command-search-index-v4'], {
  revalidate: 3600,
  tags: ['site-search', 'map-hub-search'],
});

export { buildCommandSearchStaticCatalog } from '@/lib/command-search-static';
export { mergeCommandSearchItems };