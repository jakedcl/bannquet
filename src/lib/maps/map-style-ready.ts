import type { Map as MlMap } from 'maplibre-gl';

/** Runs `work` once MapLibre has a loaded style (now or on the next `style.load`). */
export function whenMapStyleReady(map: MlMap, work: () => void): void {
  if (map.isStyleLoaded()) {
    work();
    return;
  }
  map.once('style.load', work);
}