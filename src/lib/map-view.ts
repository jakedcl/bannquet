import type { FitBoundsOptions, Map as MlMap } from 'maplibre-gl';
import { NORTHEAST_VIEW_BOUNDS } from './map';

/** Deep-link camera from `?lng=&lat=&zoom=`; missing params are ignored (not 0,0). */
export function mapViewFromSearchParams(params: URLSearchParams): { lng: number; lat: number; zoom: number } | null {
  const lngRaw = params.get('lng');
  const latRaw = params.get('lat');
  const zoomRaw = params.get('zoom');
  if (lngRaw == null || latRaw == null || zoomRaw == null) return null;
  const lng = Number(lngRaw);
  const lat = Number(latRaw);
  const zoom = Number(zoomRaw);
  if (!Number.isFinite(lng) || !Number.isFinite(lat) || !Number.isFinite(zoom)) return null;
  return { lng, lat, zoom };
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