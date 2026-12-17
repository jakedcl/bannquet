import { unstable_cache } from 'next/cache';
import type { CommandSearchItem } from '@/lib/command-search';
import { catalogToCommandItems } from '@/lib/catalog/to-command';
import { loadCatalogItems } from '@/lib/catalog/load';
import { hubRowToCommand } from '@/lib/command-search-static';
import { loadCommandSearchDynamicItems } from '@/lib/command-search-dynamic';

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
  const staticItems = catalogToCommandItems(catalog);
  const dynamicItems = await loadCommandSearchDynamicItems();
  return mergeCommandSearchItems(staticItems, dynamicItems);
}

export const loadCommandSearchIndex = unstable_cache(buildCommandSearchIndex, ['command-search-index-v2'], {
  revalidate: 3600,
  tags: ['site-search', 'map-hub-search'],
});

export { buildCommandSearchStaticCatalog } from '@/lib/command-search-static';
export { mergeCommandSearchItems };