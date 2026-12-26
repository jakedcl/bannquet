import { weatherMapObjectsFromConfig } from '@/lib/maps/objects/weather-map-catalog.server';
import { pointFromGeometry } from '@/lib/maps/objects/location';
import { WEATHER_MAP_PIN_COLORS } from '@/lib/maps/objects/weather-map-paint';
import { PIN_DOT_FILL } from '@/lib/maps/map-pin-dot';
import { PAGE_PREVIEW_NEAR_CAP, PAGE_PREVIEW_RADIUS_M, pointsNear } from '@/lib/maps/page-preview';
import type { ScenePin } from '@/lib/maps/map-scene/types';
import { allMountainPlaces } from '@/lib/mountain-weather/places';

function weatherPinColor(type: string): string {
  return WEATHER_MAP_PIN_COLORS[type] ?? WEATHER_MAP_PIN_COLORS['weather-station'] ?? '#444444';
}

/** Nearby weather-map points from the catalog database. */
export async function weatherScenePins(lat: number, lng: number): Promise<ScenePin[]> {
  const pins: ScenePin[] = [];
  for (const object of await weatherMapObjectsFromConfig()) {
    const point = pointFromGeometry(object.geometry);
    if (!point) continue;
    pins.push({
      id: object.id,
      lat: point.lat,
      lng: point.lng,
      color: weatherPinColor(object.type),
    });
  }
  return pointsNear({ lat, lng }, pins, PAGE_PREVIEW_RADIUS_M, PAGE_PREVIEW_NEAR_CAP).map((pin) => ({
    ...pin,
    color: pin.color,
  }));
}

/** Nearby weather-place pins from the catalog places blob. */
export async function backcountryScenePins(lat: number, lng: number): Promise<ScenePin[]> {
  const peaks: ScenePin[] = (await allMountainPlaces()).map((place) => ({
    id: place.id,
    lat: place.lat,
    lng: place.lng,
    color: WEATHER_MAP_PIN_COLORS['weather-place'] ?? PIN_DOT_FILL,
  }));
  return pointsNear({ lat, lng }, peaks, PAGE_PREVIEW_RADIUS_M, PAGE_PREVIEW_NEAR_CAP);
}