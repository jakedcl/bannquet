import {
  OPENFREEMAP_ATTRIBUTION,
  TERRAIN_ATTRIBUTION,
  TERRAIN_TILE_PATH,
  MAP_LOADING_BACKGROUND,
  USGS_IMAGERY_TILES,
  USGS_TILE_BOUNDS,
  USA_TOPO_TILE_MAX_ZOOM,
  USA_TOPO_TILES,
  type BasemapId,
} from './map';
import type { Map as MlMap } from 'maplibre-gl';
import { hybridUnderlayLayers } from './map-hybrid-layers';

type StyleLayer = { id: string; type: string; source?: string; minzoom?: number; paint?: Record<string, unknown>; [key: string]: unknown };
type StyleSpec = {
  version?: number;
  sources?: Record<string, unknown>;
  layers?: StyleLayer[];
  glyphs?: string;
  [key: string]: unknown;
};

const RASTER_ID = 'bannquet-raster';
const DEM_ID = 'bannquet-dem';
const HILLSHADE_ID = 'bannquet-hillshade';

function cloneStyle(style: StyleSpec): StyleSpec {
  return JSON.parse(JSON.stringify(style)) as StyleSpec;
}

function rasterMaxZoom(tiles: string): number {
  return tiles.includes('USA_Topo_Maps') ? USA_TOPO_TILE_MAX_ZOOM : 16;
}

function rasterSource(tiles: string) {
  return {
    type: 'raster',
    tiles: [tiles],
    tileSize: 256,
    maxzoom: rasterMaxZoom(tiles),
    bounds: USGS_TILE_BOUNDS,
  };
}

function demSource(terrainTiles: string) {
  return {
    type: 'raster-dem',
    tiles: [terrainTiles],
    encoding: 'terrarium',
    tileSize: 256,
    maxzoom: 13,
    attribution: TERRAIN_ATTRIBUTION,
  };
}

/** Slight mute on USGS rasters so overlays pop; paper underlay stays visible at edges. */
export const USGS_RASTER_MUTE_PAINT = {
  'raster-opacity': 0.9,
  'raster-saturation': -0.1,
  'raster-contrast': 0,
  'raster-fade-duration': 150,
} as const;

function usgsImageryOpacity(): StyleLayer['paint'] {
  return {
    ...USGS_RASTER_MUTE_PAINT,
    'raster-opacity': ['interpolate', ['linear'], ['zoom'], 4, 0, 5, 0.9],
  };
}

function usgsRasterLayer(kind: 'topo' | 'imagery'): StyleLayer {
  if (kind === 'topo') {
    return {
      id: RASTER_ID,
      type: 'raster',
      source: RASTER_ID,
      minzoom: 0,
      paint: { ...USGS_RASTER_MUTE_PAINT },
    };
  }
  return {
    id: RASTER_ID,
    type: 'raster',
    source: RASTER_ID,
    minzoom: 5,
    paint: usgsImageryOpacity(),
  };
}

/** Fill/background only, so USGS rasters are not masked by OSM linework. */
function quietUnderlay(baseLayers: StyleLayer[]): StyleLayer[] {
  return hybridUnderlayLayers({ version: 8, layers: baseLayers } as never) as StyleLayer[];
}

/** OpenFreeMap as the global fallback; paper tone on the background layer. */
function openFreeMapUnderlay(baseLayers: StyleLayer[]): StyleLayer[] {
  return baseLayers.map((layer) => {
    if (layer.id !== 'background' || layer.type !== 'background') return layer;
    return {
      ...layer,
      paint: { ...(layer.paint ?? {}), 'background-color': MAP_LOADING_BACKGROUND },
    };
  });
}

function attachUsgsRaster(
  style: StyleSpec,
  tiles: string,
  underlay: StyleLayer[],
  extraLayers: StyleLayer[] = [],
  kind: 'topo' | 'imagery' = 'topo',
): StyleSpec {
  style.sources = {
    ...(style.sources ?? {}),
    [RASTER_ID]: rasterSource(tiles),
  };
  style.layers = [...underlay, usgsRasterLayer(kind), ...extraLayers];
  return style;
}

/** USGS-only fallback when OpenFreeMap fails to load (Topo / Satellite). */
export function usgsRasterOnlyStyle(tiles: string = USA_TOPO_TILES): StyleSpec {
  const kind = tiles.includes('USGSImageryOnly') ? 'imagery' : 'topo';
  return {
    version: 8,
    sources: { [RASTER_ID]: rasterSource(tiles) },
    layers: [
      { id: 'background', type: 'background', paint: { 'background-color': MAP_LOADING_BACKGROUND } },
      usgsRasterLayer(kind),
    ],
    glyphs: 'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf',
  };
}

/**
 * Hybrid and USGS rasters on OpenFreeMap (full vector stack under the raster).
 * Outside U.S. bounds the raster layer fades out; OpenFreeMap stays visible globally.
 */
export function styleForBasemap(
  openFreeMapStyle: StyleSpec,
  basemap: BasemapId,
  terrainTiles: string = TERRAIN_TILE_PATH,
  sharedDemTiles?: string,
): StyleSpec {
  const style = cloneStyle(openFreeMapStyle);

  if (basemap === 'topo') {
    return attachUsgsRaster(style, USA_TOPO_TILES, quietUnderlay(style.layers ?? []), [], 'topo');
  }

  if (basemap === 'hybrid') {
    style.sources = {
      ...(style.sources ?? {}),
      [RASTER_ID]: rasterSource(USGS_IMAGERY_TILES),
      [DEM_ID]: demSource(sharedDemTiles ?? terrainTiles),
    };
    const baseLayers = openFreeMapUnderlay(style.layers ?? []);
    const hillshade: StyleLayer = {
      id: HILLSHADE_ID,
      type: 'hillshade',
      source: DEM_ID,
      paint: {
        'hillshade-shadow-color': '#473B24',
        'hillshade-highlight-color': '#FFFFFF',
        'hillshade-accent-color': '#715C38',
        'hillshade-illumination-direction': 315,
        'hillshade-exaggeration': 0.18,
      },
    };
    style.layers = [...baseLayers, usgsRasterLayer('imagery'), hillshade];
    return style;
  }

  const underlay = openFreeMapUnderlay(style.layers ?? []);
  return attachUsgsRaster(style, USGS_IMAGERY_TILES, underlay, [], 'imagery');
}

/** Imagery + hillshade only — used when OpenFreeMap fails to load for hybrid. */
export function hybridBasemapWithoutLabels(
  terrainTiles: string = TERRAIN_TILE_PATH,
  sharedDemTiles?: string,
): StyleSpec {
  return {
    version: 8,
    sources: {
      [RASTER_ID]: rasterSource(USGS_IMAGERY_TILES),
      [DEM_ID]: demSource(sharedDemTiles ?? terrainTiles),
    },
    layers: [
      { id: 'background', type: 'background', paint: { 'background-color': MAP_LOADING_BACKGROUND } },
      usgsRasterLayer('imagery'),
      {
        id: HILLSHADE_ID,
        type: 'hillshade',
        source: DEM_ID,
        paint: {
          'hillshade-shadow-color': '#473B24',
          'hillshade-highlight-color': '#FFFFFF',
          'hillshade-accent-color': '#715C38',
          'hillshade-illumination-direction': 315,
          'hillshade-exaggeration': 0.18,
        },
      },
    ],
    glyphs: 'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf',
  };
}

export const FALLBACK_STYLE_ATTRIBUTION = OPENFREEMAP_ATTRIBUTION;

/** OpenFreeMap's own sources. Layers drawn from them are the basemap, not Bannquet overlays. */
const OPENFREEMAP_SOURCES = new Set(['openmaptiles', 'ne2_shaded']);

type LayerRef = { id: string; type?: string; source?: unknown };

/** An OpenFreeMap basemap layer (Bannquet's own `bannquet-*` layers may reuse its source). */
function isBasemapLayer(layer: LayerRef): boolean {
  if (layer.id.startsWith('bannquet-')) return false;
  return layer.source == null || OPENFREEMAP_SOURCES.has(String(layer.source));
}

/**
 * Where the Topo / Satellite raster goes: just under the first overlay (routes, pins,
 * 3D terrain). Undefined means nothing sits above the basemap yet, so on top is right.
 * Moving it to the very top after routes are drawn covers them.
 */
export function rasterBeforeLayerId(layers: LayerRef[]): string | undefined {
  return layers.find((layer) => layer.id !== RASTER_ID && !isBasemapLayer(layer))?.id;
}

/** Ensures the USGS raster is present when a raw OpenFreeMap style is on the map. */
export function ensureUsgsRasterOnMap(map: MlMap, basemap: BasemapId): void {
  if (basemap === 'topo' || basemap === 'satellite' || basemap === 'hybrid') {
    const tiles = basemap === 'topo' ? USA_TOPO_TILES : USGS_IMAGERY_TILES;
    if (!map.getSource(RASTER_ID)) map.addSource(RASTER_ID, rasterSource(tiles) as never);
    const kind = basemap === 'topo' ? 'topo' : 'imagery';
    if (!map.getLayer(RASTER_ID)) map.addLayer(usgsRasterLayer(kind) as never);
    if (basemap === 'hybrid') {
      if (map.getLayer(HILLSHADE_ID)) map.moveLayer(RASTER_ID, HILLSHADE_ID);
      else map.moveLayer(RASTER_ID);
    } else {
      map.moveLayer(RASTER_ID, rasterBeforeLayerId(map.getStyle().layers ?? []));
    }
    if (basemap === 'topo') {
      for (const layer of map.getStyle().layers ?? []) {
        const { id, type } = layer;
        if (id === RASTER_ID || type === 'fill' || type === 'background') continue;
        // Only OpenFreeMap linework and labels; routes and pins stay visible.
        if (!isBasemapLayer(layer as LayerRef)) continue;
        try {
          map.setLayoutProperty(id, 'visibility', 'none');
        } catch {
          /* layer removed while iterating */
        }
      }
    }
  }
}