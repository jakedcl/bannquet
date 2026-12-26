import { backcountryScenePins, weatherScenePins } from '@/lib/maps/map-scene/static-marks.server';
import type { ScenePin } from '@/lib/maps/map-scene/types';

/** Nearby weather-map pins from the catalog database (server-only). */
export async function weatherPreviewPins(lat: number, lng: number): Promise<ScenePin[]> {
  return weatherScenePins(lat, lng);
}

/** Nearby weather-place pins from the catalog places blob (server-only). */
export async function backcountryPreviewPins(lat: number, lng: number): Promise<ScenePin[]> {
  return backcountryScenePins(lat, lng);
}