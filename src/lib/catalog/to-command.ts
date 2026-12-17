import type { CommandSearchItem, CommandSearchCategory } from '@/lib/command-search';
import { findWebcam } from '@/lib/mountain-weather/webcam-registry';
import type { CatalogItem, CatalogKind } from '@/lib/catalog/types';

const KIND_CATEGORY: Partial<Record<CatalogKind, CommandSearchCategory>> = {
  mountain: 'mountains',
  peak: 'mountains',
  weather_place: 'mountains',
  place: 'mountains',
  weather_station: 'stations',
  webcam: 'cameras',
  river_gauge: 'freshwater',
  freshwater_spot: 'freshwater',
  tide_station: 'saltwater',
  saltwater_spot: 'saltwater',
  menu_page: 'pages',
};

export function catalogItemToCommand(item: CatalogItem): CommandSearchItem | null {
  const category = KIND_CATEGORY[item.kind];
  if (!category) return null;
  if (!item.href.startsWith('/')) return null;
  if (
    item.kind === 'freshwater_spot'
    && !/^\/fishing\/(\d+|freshwater(?:\?|$))/.test(item.href)
  ) {
    return null;
  }

  let imageUrl: string | null = null;
  if (item.kind === 'webcam' && item.sourceId) {
    imageUrl = findWebcam(item.sourceId)?.stillUrl ?? null;
  }

  return {
    id: `catalog:${item.id}`,
    title: item.name,
    subtitle: item.region,
    category,
    href: item.href,
    mapHref: item.mapHref,
    imageUrl,
  };
}

export function catalogToCommandItems(items: readonly CatalogItem[]): CommandSearchItem[] {
  const out: CommandSearchItem[] = [];
  const seen = new Set<string>();
  for (const item of items) {
    const row = catalogItemToCommand(item);
    if (!row) continue;
    const key = `${row.category}:${row.href}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(row);
  }
  return out;
}