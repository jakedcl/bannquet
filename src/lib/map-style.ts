import {
  OPENFREEMAP_ATTRIBUTION,
  TERRAIN_ATTRIBUTION,
  TERRAIN_TILE_PATH,
  MAP_LOADING_BACKGROUND,
  USGS_IMAGERY_TILES,
  USGS_TILE_BOUNDS,
  USGS_TOPO_TILES,
  type BasemapId,
} from './map';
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

function rasterSource(tiles: string) {
  return {
    type: 'raster',
    tiles: [tiles],
    tileSize: 256,
    maxzoom: 16,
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

function usgsRasterLayer(): StyleLayer {
  return {
    id: RASTER_ID,
    type: 'raster',
    source: RASTER_ID,
    minzoom: 5,
    paint: {
      'raster-opacity': ['interpolate', ['linear'], ['zoom'], 4, 0, 5, 1],
      'raster-fade-duration': 150,
    },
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
): StyleSpec {
  style.sources = {
    ...(style.sources ?? {}),
    [RASTER_ID]: rasterSource(tiles),
  };
  style.layers = [...underlay, usgsRasterLayer(), ...extraLayers];
  return style;
}

/** USGS-only fallback when OpenFreeMap fails to load (Topo / Satellite). */
export function usgsRasterOnlyStyle(tiles: string = USGS_TOPO_TILES): StyleSpec {
  return {
    version: 8,
    sources: { [RASTER_ID]: rasterSource(tiles) },
    layers: [
      { id: 'background', type: 'background', paint: { 'background-color': MAP_LOADING_BACKGROUND } },
      usgsRasterLayer(),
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
    return attachUsgsRaster(style, USGS_TOPO_TILES, quietUnderlay(style.layers ?? []));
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
    style.layers = [...baseLayers, usgsRasterLayer(), hillshade];
    return style;
  }

  const underlay = openFreeMapUnderlay(style.layers ?? []);
  return attachUsgsRaster(style, USGS_IMAGERY_TILES, underlay);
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
      usgsRasterLayer(),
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