import { unstable_cache } from 'next/cache';
import { loadFreshwaterCatalogRows } from '@/lib/fishing/freshwater-page-data';
import type { FreshwaterRow } from '@/lib/fishing/freshwater-rows';
import { mapOpenHref } from '@/lib/maps/map-hub-search';
import type { CatalogItem } from '@/lib/catalog/types';

function catalogHref(row: FreshwaterRow): string {
  if (row.href?.startsWith('/')) return row.href;
  const params = new URLSearchParams();
  if (row.stateCode) params.set('state', row.stateCode);
  params.set('q', row.name);
  return `/fishing/freshwater?${params.toString()}`;
}

function rowToCatalogItem(row: FreshwaterRow): CatalogItem {
  const lat = row.lat;
  const lng = row.lon;
  return {
    id: `freshwater:${row.id}`,
    slug: row.site ?? null,
    kind: 'freshwater_spot',
    name: row.name,
    region: `${row.stateLabel} · ${row.kind}`,
    state: row.stateCode ?? null,
    lat: typeof lat === 'number' && Number.isFinite(lat) ? lat : null,
    lng: typeof lng === 'number' && Number.isFinite(lng) ? lng : null,
    elevationFt: null,
    tags: [row.kind],
    href: catalogHref(row),
    mapHref:
      typeof lat === 'number' && typeof lng === 'number' && Number.isFinite(lat) && Number.isFinite(lng)
        ? mapOpenHref('fishing', lat, lng, `freshwater:${row.id}`)
        : null,
    sourceId: row.site,
    where: 'water',
    meta: { freshwaterKind: row.kind },
    searchText: row.search,
  };
}

async function buildFreshwaterCatalogItems(): Promise<CatalogItem[]> {
  const rows = await loadFreshwaterCatalogRows();
  const out: CatalogItem[] = [];
  const seen = new Set<string>();
  for (const row of rows) {
    const key = `${row.stateCode ?? 'all'}:${row.kind}:${row.name}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(rowToCatalogItem(row));
  }
  return out;
}

export const loadCatalogFreshwaterItems = unstable_cache(
  buildFreshwaterCatalogItems,
  ['catalog-freshwater-v1'],
  { revalidate: 3600, tags: ['catalog', 'site-search'] },
);