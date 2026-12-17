import type { MapView } from '@/lib/maps/map-view';
import {
  formatMapDetailSelection,
  parseMapDetailSelection,
  type MapDetailSelection,
} from '@/lib/maps/map-detail-selection';

export function mapHrefWithSelection(
  baseHref: string,
  selection: MapDetailSelection,
  view?: Pick<MapView, 'lat' | 'lng' | 'zoom'> | null,
): string {
  let url: URL;
  try {
    url = new URL(baseHref, 'https://bannquet.local');
  } catch {
    return baseHref;
  }
  url.searchParams.set('selected', formatMapDetailSelection(selection));
  if (view) {
    url.searchParams.set('lat', String(view.lat));
    url.searchParams.set('lng', String(view.lng));
    url.searchParams.set('zoom', String(view.zoom));
  }
  return `${url.pathname}${url.search}`;
}

export function readMapDetailSelection(params: URLSearchParams): MapDetailSelection | null {
  return parseMapDetailSelection(params.get('selected'));
}

export function mergeMapDetailIntoSearchParams(
  params: URLSearchParams,
  selection: MapDetailSelection | null,
): URLSearchParams {
  const next = new URLSearchParams(params.toString());
  if (selection) next.set('selected', formatMapDetailSelection(selection));
  else next.delete('selected');
  return next;
}