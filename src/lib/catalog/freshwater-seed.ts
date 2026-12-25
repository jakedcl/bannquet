import { mapOpenHref } from '@/lib/maps/map-hub-search';
import type { CatalogSeedEntry, CatalogSeedPlace } from '@/lib/catalog/seed-types';
import type { FreshwaterRow } from '@/lib/fishing/freshwater-rows';
import { freshwaterRowToCatalogWire } from '@/lib/fishing/freshwater-catalog-wire';
import {
  freshwaterSpotMapHref,
  isFreshwaterGaugePageHref,
} from '@/lib/catalog/freshwater-spot-href';

export function freshwaterCatalogHref(row: FreshwaterRow): string {
  if (row.href && isFreshwaterGaugePageHref(row.href)) return row.href;
  if (row.site && /^\d+$/.test(row.site)) return `/fishing/${row.site}`;
  return freshwaterSpotMapHref(`freshwater:${row.id}`, row.lat, row.lon);
}

export function freshwaterToSeed(
  row: FreshwaterRow,
  stockingYear?: string | null,
): { place: CatalogSeedPlace; entry: CatalogSeedEntry } {
  const lat = row.lat;
  const lng = row.lon;
  const placeId = `freshwater:${row.id}`;
  const wire = freshwaterRowToCatalogWire(row);
  if (stockingYear && row.id.startsWith('ny-stock-')) wire.stockingYear = stockingYear;
  return {
    place: {
      id: placeId,
      name: row.name,
      lat: typeof lat === 'number' && Number.isFinite(lat) ? lat : null,
      lng: typeof lng === 'number' && Number.isFinite(lng) ? lng : null,
      elevationFt: null,
      state: row.stateCode ?? null,
      region: `${row.stateLabel} · ${row.kind}`,
      terrain: 'water',
    },
    entry: {
      id: `freshwater:${row.id}`,
      placeId,
      slug: row.site ?? null,
      kind: 'freshwater_spot',
      name: row.name,
      region: `${row.stateLabel} · ${row.kind}`,
      state: row.stateCode ?? null,
      lat: typeof lat === 'number' && Number.isFinite(lat) ? lat : null,
      lng: typeof lng === 'number' && Number.isFinite(lng) ? lng : null,
      elevationFt: null,
      tags: [row.kind],
      href: freshwaterCatalogHref(row),
      mapHref:
        typeof lat === 'number' && typeof lng === 'number' && Number.isFinite(lat) && Number.isFinite(lng)
          ? mapOpenHref('fishing', lat, lng, `freshwater:${row.id}`)
          : null,
      sourceId: row.site,
      where: 'water',
      meta: { freshwaterKind: row.kind, wire },
      searchText: row.search,
    },
  };
}
