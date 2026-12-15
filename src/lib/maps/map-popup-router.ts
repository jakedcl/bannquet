import type { Map as MlMap, PointLike, Popup } from 'maplibre-gl';
import { openMapPopup } from '@/components/map/mount-popup';
import { dedupeMapPopupHits } from '@/lib/maps/map-popup-hit-dedupe';
import { withPopupAt } from '@/lib/maps/popup-grid-forecast-chip';
import type { MapPopupModel } from '@/lib/maps/popup-model';

type RenderedFeature = ReturnType<MlMap['queryRenderedFeatures']>[number];

export type MapPopupHit = {
  layerId: string;
  feature: RenderedFeature;
};

export { dedupeMapPopupHits } from '@/lib/maps/map-popup-hit-dedupe';

export function queryMapPopupHits(map: MlMap, point: PointLike, layerIds: readonly string[]): MapPopupHit[] {
  const layers = layerIds.filter((id) => Boolean(map.getLayer(id)));
  if (layers.length === 0) return [];
  const features = map.queryRenderedFeatures(point, { layers });
  return features.map((feature) => ({
    layerId: feature.layer?.id ?? layers[0]!,
    feature,
  }));
}

export type BuildMapPopupModel = (hit: MapPopupHit, lngLat: { lng: number; lat: number }) => MapPopupModel | null;

/**
 * One popup for everything under the tap. A single hit uses the normal card; several hits list choices first.
 */
export function openMapPopupFromHits(
  map: MlMap,
  lngLat: { lng: number; lat: number },
  hits: readonly MapPopupHit[],
  build: BuildMapPopupModel,
  options: { close?: () => void; onOpen?: (popup: Popup) => void } = {},
): Popup | null {
  const models: MapPopupModel[] = [];
  for (const hit of dedupeMapPopupHits(hits)) {
    const model = build(hit, lngLat);
    if (!model) continue;
    const at = popupLngLatFromFeature(hit.feature, lngLat);
    models.push(withPopupAt(model, { lat: at.lat, lng: at.lng }));
  }
  if (models.length === 0) return null;
  options.close?.();
  const popup = openMapPopup(map, lngLat, models.length === 1 ? models[0]! : models);
  options.onOpen?.(popup);
  return popup;
}

/** Point geometry uses its coordinates; lines and fills use the tap location. */
export function popupLngLatFromFeature(
  feature: RenderedFeature,
  fallback: { lng: number; lat: number },
): { lng: number; lat: number } {
  const geometry = feature.geometry;
  if (geometry?.type === 'Point' && geometry.coordinates.length >= 2) {
    return { lng: geometry.coordinates[0]!, lat: geometry.coordinates[1]! };
  }
  return fallback;
}