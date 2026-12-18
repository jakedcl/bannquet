import { SHORE_SPOTS } from '@/lib/fishing/shore-spots';
import { loadPeaksGeoJson, loadWaterStationsGeoJson } from '@/lib/maps/static-map-features';
import { weatherMapObjectsFromConfig } from '@/lib/maps/objects/weather-map-catalog.server';
import { pointFromGeometry } from '@/lib/maps/objects/location';
import { WEATHER_MAP_PIN_COLORS } from '@/lib/maps/objects/weather-map-paint';
import { PIN_DOT_FILL } from '@/lib/maps/map-pin-dot';
import { WATER_PIN_COLOR } from '@/lib/fishing/water-places';
import { PAGE_PREVIEW_NEAR_CAP, PAGE_PREVIEW_RADIUS_M, pointsNear } from '@/lib/maps/page-preview';
import type { ScenePin } from '@/lib/maps/map-scene/types';

function weatherPinColor(type: string): string {
  return WEATHER_MAP_PIN_COLORS[type] ?? WEATHER_MAP_PIN_COLORS['weather-station'] ?? '#444444';
}

function tideKindColor(kind: string): string {
  if (kind === 'river') return WATER_PIN_COLOR.River;
  return WATER_PIN_COLOR.Lake;
}

/** Nearby weather-map points from static config (no network). */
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

/**
 * Nearby fishing pins: NOAA/USGS station points from bundled GeoJSON plus curated shore spots.
 * Vector tiles and viewport GIS are not loaded in the preview (gaps stay honest).
 */
export function fishingScenePins(lat: number, lng: number): ScenePin[] {
  const stations: ScenePin[] = loadWaterStationsGeoJson().features.map((feature) => {
    const [lng, lat] = feature.geometry.coordinates;
    const kind = feature.properties.kind;
    return {
      id: feature.properties.id,
      lat,
      lng,
      color: tideKindColor(kind),
    };
  });
  const shore: ScenePin[] = SHORE_SPOTS.map((spot) => ({
    id: spot.slug,
    lat: spot.lat,
    lng: spot.lon,
    color: WATER_PIN_COLOR.Lake,
  }));
  const merged = [...stations, ...shore];
  return pointsNear({ lat, lng }, merged, PAGE_PREVIEW_RADIUS_M, PAGE_PREVIEW_NEAR_CAP);
}

/** Catalog peaks (weather places) near a backcountry/community preview. */
export function backcountryScenePins(lat: number, lng: number): ScenePin[] {
  const peaks: ScenePin[] = loadPeaksGeoJson().features.map((feature) => {
    const [lng, lat] = feature.geometry.coordinates;
    return {
      id: feature.properties.id,
      lat,
      lng,
      color: WEATHER_MAP_PIN_COLORS['weather-place'] ?? PIN_DOT_FILL,
    };
  });
  return pointsNear({ lat, lng }, peaks, PAGE_PREVIEW_RADIUS_M, PAGE_PREVIEW_NEAR_CAP);
}