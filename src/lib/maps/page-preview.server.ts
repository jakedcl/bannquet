import { weatherScenePins } from '@/lib/maps/map-scene/static-marks.server';
import type { ScenePin } from '@/lib/maps/map-scene/types';

/** Nearby weather-map pins from the catalog database (server-only). */
export async function weatherPreviewPins(lat: number, lng: number): Promise<ScenePin[]> {
  return weatherScenePins(lat, lng);
}