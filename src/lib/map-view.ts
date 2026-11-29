import type { FitBoundsOptions, Map as MlMap } from 'maplibre-gl';
import { NORTHEAST_VIEW_BOUNDS } from './map';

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