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

type StyleLayer = { id: string; type: string; source?: string; [key: string]: unknown };
type StyleSpec = {
  version?: number;
  sources?: Record<string, unknown>;
  layers?: StyleLayer[];
  [key: string]: unknown;
};

const RASTER_ID = 'bannquet-raster';
const DEM_ID = 'bannquet-dem';
const HILLSHADE_ID = 'bannquet-hillshade';

function cloneStyle(style: StyleSpec): StyleSpec {
  return JSON.parse(JSON.stringify(style)) as StyleSpec;
}

function rasterSource(tiles: string, useBounds = true) {
  return {
    type: 'raster',
    tiles: [tiles],
    tileSize: 256,
    maxzoom: 16,
    ...(useBounds ? { bounds: USGS_TILE_BOUNDS } : {}),
  };
}

function demSource(terrainTiles: string) {
  return {
    type: 'raster-dem',
    tiles: [terrainTiles],
    encoding: 'terrarium',
    tileSize: 256,
    maxzoom: 15,
    attribution: TERRAIN_ATTRIBUTION,
  };
}

/**
 * Hybrid and USGS layers sit on OpenFreeMap outside U.S. coverage (source `bounds` on USGS rasters).
 * Hybrid is imagery + hillshade; topo details are added in the client (contours, trails, labels).
 */
export function styleForBasemap(
  openFreeMapStyle: StyleSpec,
  basemap: BasemapId,
  terrainTiles: string = TERRAIN_TILE_PATH,
  sharedDemTiles?: string,
): StyleSpec {
  const style = cloneStyle(openFreeMapStyle);
  const baseLayers = style.layers ?? [];
  const usgsTiles = basemap === 'topo' ? USGS_TOPO_TILES : USGS_IMAGERY_TILES;

  style.sources = {
    ...(style.sources ?? {}),
    [RASTER_ID]: rasterSource(usgsTiles, true),
  };

  const rasterLayer: StyleLayer = {
    id: RASTER_ID,
    type: 'raster',
    source: RASTER_ID,
    paint: { 'raster-fade-duration': 0 },
  };

  if (basemap === 'satellite') {
    const underlays = hybridUnderlayLayers(openFreeMapStyle as never);
    style.layers = [...underlays, rasterLayer];
    return style;
  }

  if (basemap === 'hybrid') {
    style.sources[DEM_ID] = demSource(sharedDemTiles ?? terrainTiles);
    const underlays = hybridUnderlayLayers(openFreeMapStyle as never);
    const hillshade: StyleLayer = {
      id: HILLSHADE_ID,
      type: 'hillshade',
      source: DEM_ID,
      paint: {
        'hillshade-shadow-color': '#473B24',
        'hillshade-highlight-color': '#FFFFFF',
        'hillshade-accent-color': '#715C38',
        'hillshade-illumination-direction': 315,
        'hillshade-exaggeration': 0.22,
      },
    };
    style.layers = [...underlays, rasterLayer, hillshade];
    return style;
  }

  // Topo and satellite: full OpenFreeMap fallback under a bounded USGS raster.
  style.layers = [...baseLayers, rasterLayer];
  return style;
}

/** Imagery + hillshade only — used when OpenFreeMap fails to load for hybrid. */
export function hybridBasemapWithoutLabels(
  terrainTiles: string = TERRAIN_TILE_PATH,
  sharedDemTiles?: string,
): StyleSpec {
  return {
    version: 8,
    sources: {
      [RASTER_ID]: rasterSource(USGS_IMAGERY_TILES, true),
      [DEM_ID]: demSource(sharedDemTiles ?? terrainTiles),
    },
    layers: [
      { id: 'background', type: 'background', paint: { 'background-color': MAP_LOADING_BACKGROUND } },
      { id: RASTER_ID, type: 'raster', source: RASTER_ID },
      {
        id: HILLSHADE_ID,
        type: 'hillshade',
        source: DEM_ID,
        paint: {
          'hillshade-shadow-color': '#473B24',
          'hillshade-highlight-color': '#FFFFFF',
          'hillshade-accent-color': '#715C38',
          'hillshade-illumination-direction': 315,
          'hillshade-exaggeration': 0.22,
        },
      },
    ],
    glyphs: 'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf',
  };
}

export const FALLBACK_STYLE_ATTRIBUTION = OPENFREEMAP_ATTRIBUTION;