import { mapOpenHref } from '@/lib/maps/map-hub-search';

const GAUGE_PAGE = /^\/fishing\/\d+$/;
const RETIRED_FRESHWATER_BOARD = /^\/fishing\/freshwater(?:\?|$)/;

export function isFreshwaterGaugePageHref(href: string): boolean {
  return GAUGE_PAGE.test(href);
}

export function isRetiredFreshwaterBoardHref(href: string): boolean {
  return RETIRED_FRESHWATER_BOARD.test(href);
}

/** Fishing-map URL that opens this catalog row, with coordinates when the catalog has them. */
export function freshwaterSpotMapHref(
  id: string,
  lat: number | null | undefined,
  lng: number | null | undefined,
): string {
  if (
    typeof lat === 'number'
    && typeof lng === 'number'
    && Number.isFinite(lat)
    && Number.isFinite(lng)
  ) {
    return mapOpenHref('fishing', lat, lng, id);
  }
  const params = new URLSearchParams({ preset: 'fish', selected: id });
  return `/map?${params.toString()}`;
}

/**
 * Page or map URL for a freshwater catalog row.
 * Gauge sites keep `/fishing/[site]`. GIS and stocking spots open the fishing map.
 */
export function freshwaterSpotOpenHref(input: {
  id: string;
  href: string;
  mapHref: string | null;
  lat: number | null;
  lng: number | null;
}): string {
  if (isFreshwaterGaugePageHref(input.href)) return input.href;
  if (input.href.startsWith('/map')) return input.href;
  if (input.mapHref?.startsWith('/map')) return input.mapHref;
  if (isRetiredFreshwaterBoardHref(input.href) || !input.href.startsWith('/')) {
    return freshwaterSpotMapHref(input.id, input.lat, input.lng);
  }
  return input.href;
}
