import { createRoot } from 'react-dom/client';
import { Popup, type Map as MlMap, type MapLayerMouseEvent } from 'maplibre-gl';
import { PointForecastPopup } from '@/components/map/PointForecastPopup';
import { mapPopupHitLayerIds } from '@/lib/maps/map-popup-hit-layers';
import { MAP_POPUP_COVERED_EVENT, boxesOverlap } from '@/lib/maps/overlay-layout';

function clickReach(): number {
  if (typeof window === 'undefined') return 12;
  return window.matchMedia('(pointer: coarse)').matches ? 24 : 12;
}

function routeHit(map: MlMap, point: { x: number; y: number }): boolean {
  if (!map.getLayer('explore-route-hit')) return false;
  const reach = clickReach();
  const box: [[number, number], [number, number]] = [
    [point.x - reach, point.y - reach],
    [point.x + reach, point.y + reach],
  ];
  return map.queryRenderedFeatures(box, { layers: ['explore-route-hit'] }).length > 0;
}

/**
 * On the unified map, a bare-ground tap opens a brief NWS grid forecast in the shared popup card.
 * Feature layers keep their own popups; this handler does nothing when something else was hit.
 */
export function mountMapPointForecastClick(map: MlMap): () => void {
  let popup: Popup | null = null;

  const onClick = (event: MapLayerMouseEvent) => {
    const layers = mapPopupHitLayerIds(map);
    if (layers.length > 0 && map.queryRenderedFeatures(event.point, { layers }).length > 0) return;
    if (routeHit(map, event.point)) return;

    const lat = event.lngLat.lat;
    const lng = event.lngLat.lng;
    popup?.remove();
    popup = null;

    const node = document.createElement('div');
    const root = createRoot(node);
    popup = new Popup({
      closeButton: false,
      closeOnClick: true,
      maxWidth: 'none',
      className: 'explore-popup',
      offset: 10,
      focusAfterOpen: false,
    })
      .setLngLat([lng, lat])
      .setDOMContent(node)
      .addTo(map);
    root.render(<PointForecastPopup lat={lat} lng={lng} onClose={() => popup?.remove()} />);
    requestAnimationFrame(() => {
      const card = popup?.getElement()?.getBoundingClientRect();
      if (!card) return;
      const stack = map.getContainer().closest('.map-overlay')?.querySelectorAll('.map-overlay__stack > *');
      for (const panel of Array.from(stack ?? [])) {
        if (boxesOverlap(card, panel.getBoundingClientRect())) {
          window.dispatchEvent(new CustomEvent(MAP_POPUP_COVERED_EVENT));
          break;
        }
      }
    });
    popup.on('close', () => {
      setTimeout(() => root.unmount(), 0);
      if (popup) popup = null;
    });
  };

  map.on('click', onClick);
  return () => {
    map.off('click', onClick);
    popup?.remove();
    popup = null;
  };
}