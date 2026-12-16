import type { MapPopupModel } from '@/lib/maps/popup-model';

/** Rendered feature fields the popup builders read (no MapLibre import for node tests). */
export type MapPopupFeature = {
  id?: string | number;
  properties?: Record<string, unknown> | null;
  geometry?: GeoJSON.Geometry;
};

export type MapPopupHit = {
  layerId: string;
  feature: MapPopupFeature;
};

export type BuildMapPopupModel = (hit: MapPopupHit, lngLat: { lng: number; lat: number }) => MapPopupModel | null;

/** Point geometry uses its coordinates; lines and fills use the tap location. */
export function popupLngLatFromFeature(
  feature: MapPopupFeature,
  fallback: { lng: number; lat: number },
): { lng: number; lat: number } {
  const geometry = feature.geometry;
  if (geometry?.type === 'Point' && geometry.coordinates.length >= 2) {
    return { lng: geometry.coordinates[0]!, lat: geometry.coordinates[1]! };
  }
  return fallback;
}