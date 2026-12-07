import type { FitBoundsOptions, Map as MlMap } from 'maplibre-gl';
import { NORTHEAST_VIEW_BOUNDS } from './map';

export type MapView = { lng: number; lat: number; zoom: number };

/**
 * Zoom that shows about 10 miles across a 390px phone at Northeast latitudes
 * (about a 5-mile radius). At lat 44°, 156543 * cos(44°) / 2^11.5 ≈ 38.9 m/px,
 * so 390px is about 9.4 miles across.
 */
export const PLACE_DEEP_LINK_ZOOM = 11.5;

function firstSearchParam(value?: string | string[]): string | undefined {
  if (Array.isArray(value)) return value[0];
  return value;
}

/** Deep-link camera from `?lng=&lat=&zoom=`. Zoom defaults to PLACE_DEEP_LINK_ZOOM when only lng/lat are set. */
export function mapViewFromSearchParams(params: URLSearchParams): MapView | null {
  const lngRaw = params.get('lng');
  const latRaw = params.get('lat');
  if (lngRaw == null || latRaw == null) return null;
  const lng = Number(lngRaw);
  const lat = Number(latRaw);
  if (!Number.isFinite(lng) || !Number.isFinite(lat)) return null;
  const zoomRaw = params.get('zoom');
  const zoom = zoomRaw == null || zoomRaw === '' ? PLACE_DEEP_LINK_ZOOM : Number(zoomRaw);
  if (!Number.isFinite(zoom)) return null;
  return { lng, lat, zoom };
}

/** Same as mapViewFromSearchParams, for Next.js page searchParams records. */
export function mapViewFromRecord(params: {
  lat?: string | string[];
  lng?: string | string[];
  zoom?: string | string[];
}): MapView | null {
  const query = new URLSearchParams();
  const lng = firstSearchParam(params.lng);
  const lat = firstSearchParam(params.lat);
  const zoom = firstSearchParam(params.zoom);
  if (lng != null) query.set('lng', lng);
  if (lat != null) query.set('lat', lat);
  if (zoom != null) query.set('zoom', zoom);
  return mapViewFromSearchParams(query);
}

export function jumpToMapView(map: Pick<MlMap, 'jumpTo'>, view: MapView): void {
  map.jumpTo({ center: [view.lng, view.lat], zoom: view.zoom });
}

/** Open /map on the Northeast instead of world-fit around distant pins and routes. */
export function fitNortheastHomeView(map: Pick<MlMap, 'fitBounds'>, bottomInset = 0): void {
  const [west, south, east, north] = NORTHEAST_VIEW_BOUNDS;
  map.fitBounds(
    [
      [west, south],
      [east, north],
    ],
    {
      padding: { top: 48, bottom: Math.max(56, bottomInset + 40), left: 40, right: 40 },
      maxZoom: 7,
      duration: 0,
    } satisfies FitBoundsOptions,
  );
}
