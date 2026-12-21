import type { CommandSearchItem } from '@/lib/command-search';
import { loadCatalogCommandSearchItems } from '@/lib/command-search-catalog';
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
  const [staticItems, dynamicItems, backcountry] = await Promise.all([
    loadCatalogCommandSearchItems(),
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

// The complete response may exceed the Data Cache limit. Cache the catalog shards,
// not the aggregate assembled for the search API.
export const loadCommandSearchIndex = buildCommandSearchIndex;

export { buildCommandSearchStaticCatalog } from '@/lib/command-search-static';
export { mergeCommandSearchItems };