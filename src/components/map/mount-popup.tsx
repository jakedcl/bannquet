import { createRoot } from 'react-dom/client';
import { Popup, type Map as MlMap } from 'maplibre-gl';
import { MapPopupCard } from '@/components/map/MapPopupCard';
import { popupAnchorLngLat, stackPopupForecastAt } from '@/lib/maps/popup-grid-forecast-chip';
import type { MapPopupModel } from '@/lib/maps/popup-model';
import { MAP_POPUP_COVERED_EVENT, boxesOverlap } from '@/lib/maps/overlay-layout';

/** Scrolling over the card zooms the map, unless the card itself has more to scroll (incl. trackpad pinch via ctrlKey). */
export function bindMapPopupWheelToMap(map: MlMap, popup: Popup): () => void {
  const popupEl = popup.getElement();
  const passWheelToMap = (event: WheelEvent) => {
    const cardEl = popupEl.querySelector('article');
    if (cardEl && cardEl.scrollHeight > cardEl.clientHeight + 1) {
      const atTop = cardEl.scrollTop <= 0;
      const atBottom = cardEl.scrollTop + cardEl.clientHeight >= cardEl.scrollHeight - 1;
      if (event.deltaY < 0 ? !atTop : !atBottom) return;
    }
    event.preventDefault();
    map.getCanvasContainer().dispatchEvent(new WheelEvent('wheel', event));
  };
  popupEl.addEventListener('wheel', passWheelToMap, { passive: false });
  return () => popupEl.removeEventListener('wheel', passWheelToMap);
}

/**
 * Opens the shared popup card on a MapLibre map. The caller keeps the returned popup (to close the last one before
 * opening the next). The React tree is unmounted when the popup closes, however it closes.
 */
export function openMapPopup(
  map: MlMap,
  lngLat: { lng: number; lat: number },
  model: MapPopupModel | readonly MapPopupModel[],
  options: { onClose?: () => void } = {},
): Popup {
  const models = Array.isArray(model) ? model : [model];
  const primary = models[0]!;
  const choices = models.length > 1 ? models : undefined;
  const node = document.createElement('div');
  const root = createRoot(node);
  const popup = new Popup({
    closeButton: false,
    closeOnClick: true,
    maxWidth: 'none',
    className: 'explore-popup',
    offset: 10,
    focusAfterOpen: false,
  })
    .setLngLat([lngLat.lng, lngLat.lat])
    .setDOMContent(node)
    .addTo(map);
  const clickAt = { lat: lngLat.lat, lng: lngLat.lng };
  const anchorToChoice = (picked: MapPopupModel) => {
    const at = popupAnchorLngLat(picked, clickAt);
    popup.setLngLat([at.lng, at.lat]);
  };
  root.render(
    <MapPopupCard
      model={primary}
      choices={choices}
      stackForecastAt={choices ? stackPopupForecastAt(models) : undefined}
      onPickChoice={choices ? anchorToChoice : undefined}
      onClose={() => popup.remove()}
    />,
  );
  const unbindWheel = bindMapPopupWheelToMap(map, popup);
  // The legend and layers panel sit above the map. When the card lands under one, ask the screen to fold it away.
  requestAnimationFrame(() => {
    const card = popup.getElement()?.getBoundingClientRect();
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
    unbindWheel();
    // Unmount after the current event so React is not torn down mid-render.
    setTimeout(() => root.unmount(), 0);
    options.onClose?.();
  });
  return popup;
}
