import {
  BASEMAP_ATTRIBUTION,
  OPENFREEMAP_ATTRIBUTION,
  TERRAIN_ATTRIBUTION,
  TERRAIN_TILE_PATH,
  USGS_IMAGERY_TILES,
  USGS_TILE_BOUNDS,
  USGS_TOPO_TILES,
  type BasemapId,
} from './map';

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

function rasterSource(tiles: string, attribution: string) {
  return {
    type: 'raster',
    tiles: [tiles],
    tileSize: 256,
    maxzoom: 16,
    bounds: USGS_TILE_BOUNDS,
    attribution,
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

function isOverlayLayer(layer: StyleLayer): boolean {
  return layer.type === 'symbol' || layer.type === 'line';
}

/**
 * Hybrid and USGS layers sit on OpenFreeMap outside U.S. coverage (source `bounds` on USGS rasters).
 * Hybrid adds Terrarium hillshade and OpenFreeMap symbol/line overlays on imagery.
 */
export function styleForBasemap(
  openFreeMapStyle: StyleSpec,
  basemap: BasemapId,
  terrainTiles: string = TERRAIN_TILE_PATH,
): StyleSpec {
  const style = cloneStyle(openFreeMapStyle);
  const baseLayers = style.layers ?? [];
  const usgsTiles = basemap === 'topo' ? USGS_TOPO_TILES : USGS_IMAGERY_TILES;

  style.sources = {
    ...(style.sources ?? {}),
    [RASTER_ID]: rasterSource(usgsTiles, BASEMAP_ATTRIBUTION[basemap]),
  };

  const rasterLayer: StyleLayer = { id: RASTER_ID, type: 'raster', source: RASTER_ID };

  if (basemap === 'hybrid') {
    style.sources[DEM_ID] = demSource(terrainTiles);
    const underlays = baseLayers.filter((layer) => !isOverlayLayer(layer));
    const overlays = baseLayers.filter(isOverlayLayer);
    const hillshade: StyleLayer = {
      id: HILLSHADE_ID,
      type: 'hillshade',
      source: DEM_ID,
      paint: {
        'hillshade-shadow-color': '#473B24',
        'hillshade-highlight-color': '#FFFFFF',
        'hillshade-accent-color': '#715C38',
        'hillshade-illumination-direction': 315,
        'hillshade-exaggeration': 0.35,
      },
    };
    style.layers = [...underlays, rasterLayer, hillshade, ...overlays];
    return style;
  }

  // Topo and satellite: full OpenFreeMap fallback under a bounded USGS raster.
  style.layers = [...baseLayers, rasterLayer];
  return style;
}

/** Imagery + hillshade only — used when OpenFreeMap fails to load for hybrid. */
export function hybridBasemapWithoutLabels(terrainTiles: string = TERRAIN_TILE_PATH): StyleSpec {
  return {
    version: 8,
    sources: {
      [RASTER_ID]: rasterSource(USGS_IMAGERY_TILES, BASEMAP_ATTRIBUTION.hybrid),
      [DEM_ID]: demSource(terrainTiles),
    },
    layers: [
      { id: 'background', type: 'background', paint: { 'background-color': '#e8eef0' } },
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
          'hillshade-exaggeration': 0.35,
        },
      },
    ],
    glyphs: 'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf',
  };
}

export const FALLBACK_STYLE_ATTRIBUTION = OPENFREEMAP_ATTRIBUTION;