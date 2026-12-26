import { SHORE_SPOTS } from '@/lib/fishing/shore-spots';
import { loadWaterStationsGeoJson } from '@/lib/maps/static-map-features';
import { WATER_PIN_COLOR } from '@/lib/fishing/water-places';
import { PAGE_PREVIEW_NEAR_CAP, PAGE_PREVIEW_RADIUS_M, pointsNear } from '@/lib/maps/page-preview';
import type { ScenePin } from '@/lib/maps/map-scene/types';

function tideKindColor(kind: string): string {
  if (kind === 'river') return WATER_PIN_COLOR.River;
  return WATER_PIN_COLOR.Lake;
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