import { GROUP_MAP_BASEMAPS, normalizeBasemap, type BasemapId } from '@/lib/maps/map';

export type MapBaseMode = (typeof GROUP_MAP_BASEMAPS)[number];

export const MAP_BASE_MODE_KEY = 'bannquet:map-base-mode';
/** Legacy community / explore map (may hold fishing or backcountry). */
export const MAP_LAYER_BASEMAP_KEY = 'bannquet:map-basemap';
export const MAP_LAYER_BASEMAP_CHOSEN_KEY = 'bannquet:map-basemap-chosen';
/** Legacy weather map — migrated into `MAP_BASE_MODE_KEY`. */
export const LEGACY_WEATHER_BASEMAP_KEY = 'bannquet:weather-map-basemap';

export const DEFAULT_MAP_BASE_MODE: MapBaseMode = 'topo';

export function isMapBaseMode(value: string | null | undefined): value is MapBaseMode {
  return (GROUP_MAP_BASEMAPS as readonly string[]).includes(value ?? '');
}

export function coerceMapBaseMode(value: BasemapId | null | undefined, fallback: MapBaseMode = DEFAULT_MAP_BASE_MODE): MapBaseMode {
  if (value && isMapBaseMode(value)) return value;
  return fallback;
}

/** Loads satellite / topo / hybrid, migrating older keys once. */
export function loadMapBaseMode(): MapBaseMode {
  try {
    const dedicated = normalizeBasemap(
      typeof localStorage !== 'undefined' ? localStorage.getItem(MAP_BASE_MODE_KEY) : null,
    );
    if (dedicated && isMapBaseMode(dedicated)) return dedicated;

    const legacyWeather = normalizeBasemap(
      typeof localStorage !== 'undefined' ? localStorage.getItem(LEGACY_WEATHER_BASEMAP_KEY) : null,
    );
    if (legacyWeather && isMapBaseMode(legacyWeather)) {
      persistMapBaseMode(legacyWeather);
      return legacyWeather;
    }

    const legacyMap = normalizeBasemap(
      typeof localStorage !== 'undefined' ? localStorage.getItem(MAP_LAYER_BASEMAP_KEY) : null,
    );
    if (legacyMap && isMapBaseMode(legacyMap)) {
      persistMapBaseMode(legacyMap);
      return legacyMap;
    }
  } catch {
    /* private mode */
  }
  return DEFAULT_MAP_BASE_MODE;
}

export function persistMapBaseMode(mode: MapBaseMode): void {
  try {
    localStorage.setItem(MAP_BASE_MODE_KEY, mode);
    localStorage.setItem(MAP_LAYER_BASEMAP_KEY, mode);
  } catch {
    /* private mode */
  }
}

/** Raster style id for the shared map host when the layer profile is fishing or backcountry. */
export function rasterBasemapForLayers(layerBasemap: BasemapId, baseMode: MapBaseMode): MapBaseMode | BasemapId {
  if (layerBasemap === 'fishing' || layerBasemap === 'backcountry') return baseMode;
  return layerBasemap;
}