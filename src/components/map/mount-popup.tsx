import { createRoot } from 'react-dom/client';
import { Popup, type Map as MlMap } from 'maplibre-gl';
import { MapPopupCard } from '@/components/map/MapPopupCard';
import type { MapPopupModel } from '@/lib/maps/popup-model';

/**
 * Opens the shared popup card on a MapLibre map. The caller keeps the returned popup (to close the last one before
 * opening the next). The React tree is unmounted when the popup closes, however it closes.
 */
export function openMapPopup(
  map: MlMap,
  lngLat: { lng: number; lat: number },
  model: MapPopupModel,
  options: { onClose?: () => void } = {},
): Popup {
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
  root.render(<MapPopupCard model={model} onClose={() => popup.remove()} />);
  popup.on('close', () => {
    // Unmount after the current event so React is not torn down mid-render.
    setTimeout(() => root.unmount(), 0);
    options.onClose?.();
  });
  return popup;
}
