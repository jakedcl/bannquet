import {
  OPENFREEMAP_ATTRIBUTION,
  TERRAIN_TILE_PATH,
  MAP_LOADING_BACKGROUND,
  ESRI_WORLD_PHYSICAL_MAX_ZOOM,
  ESRI_WORLD_PHYSICAL_TILES,
  ESRI_WORLD_TOPO_MAX_ZOOM,
  ESRI_WORLD_TOPO_TILES,
  ESRI_WORLD_IMAGERY_MAX_ZOOM,
  ESRI_WORLD_IMAGERY_TILES,
  USGS_TILE_BOUNDS,
  USA_TOPO_TILE_MAX_ZOOM,
  USA_TOPO_TILES,
  type BasemapId,
} from './map';
import type { Map as MlMap } from 'maplibre-gl';
import { DEPTH_LAYER_IDS } from './map-depth';
import { BACKCOUNTRY_LAYER_IDS } from './layers/backcountry-meta';
import { FISHING_PLACE_LAYER_IDS } from './layers/fishing-meta';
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

const HYBRID_QUADS_SRC = 'bannquet-hybrid-quads';
export const HYBRID_QUADS_LAYER = 'bannquet-hybrid-quads';

const TOPO_PHYSICAL_SRC = 'bannquet-topo-physical';
const TOPO_WORLD_SRC = 'bannquet-topo-world';
const TOPO_USA_SRC = 'bannquet-topo-usa';

export const TOPO_PHYSICAL_LAYER = 'bannquet-topo-physical';
export const TOPO_WORLD_LAYER = 'bannquet-topo-world';
export const TOPO_USA_LAYER = 'bannquet-topo-usa';

export const TOPO_RASTER_LAYER_IDS = new Set([
  TOPO_PHYSICAL_LAYER,
  TOPO_WORLD_LAYER,
  TOPO_USA_LAYER,
]);

function cloneStyle(style: StyleSpec): StyleSpec {
  return JSON.parse(JSON.stringify(style)) as StyleSpec;
}

function rasterMaxZoom(tiles: string): number {
  if (tiles.includes('USA_Topo_Maps')) return USA_TOPO_TILE_MAX_ZOOM;
  if (tiles.includes('World_Imagery')) return ESRI_WORLD_IMAGERY_MAX_ZOOM;
  return 16;
}

function rasterSource(tiles: string) {
  const globalImagery = tiles.includes('World_Imagery');
  return {
    type: 'raster',
    tiles: [tiles],
    tileSize: 256,
    maxzoom: rasterMaxZoom(tiles),
    ...(globalImagery ? {} : { bounds: USGS_TILE_BOUNDS }),
  };
}

/** Slight mute on USGS rasters so overlays pop; paper underlay stays visible at edges. */
export const USGS_RASTER_MUTE_PAINT = {
  'raster-opacity': 0.9,
  'raster-saturation': -0.1,
  'raster-contrast': 0,
  'raster-fade-duration': 150,
} as const;

function esriWorldImageryPaint(): StyleLayer['paint'] {
  return {
    'raster-opacity': ['interpolate', ['linear'], ['zoom'], 4, 0, 5, 1],
    'raster-fade-duration': 150,
  };
}

const TOPO_MUTE_FIELDS = {
  'raster-saturation': USGS_RASTER_MUTE_PAINT['raster-saturation'],
  'raster-contrast': USGS_RASTER_MUTE_PAINT['raster-contrast'],
  'raster-fade-duration': USGS_RASTER_MUTE_PAINT['raster-fade-duration'],
} as const;

/** Esri physical / world / U.S. quad stack with zoom crossfades (opacity peaks at 0.9). */
function topoPhysicalPaint(): StyleLayer['paint'] {
  return {
    ...TOPO_MUTE_FIELDS,
    'raster-opacity': ['interpolate', ['linear'], ['zoom'], 0, 0.9, 8, 0.9, 9, 0],
  };
}

function topoWorldPaint(): StyleLayer['paint'] {
  return {
    ...TOPO_MUTE_FIELDS,
    'raster-opacity': ['interpolate', ['linear'], ['zoom'], 8, 0, 9, 0.9, 11, 0.9, 12, 0],
  };
}

function topoUsaPaint(): StyleLayer['paint'] {
  return {
    ...TOPO_MUTE_FIELDS,
    'raster-opacity': ['interpolate', ['linear'], ['zoom'], 11, 0, 12, 0.9, 15, 0.9],
  };
}

function topoStackSources(): StyleSpec['sources'] {
  return {
    [TOPO_PHYSICAL_SRC]: {
      type: 'raster',
      tiles: [ESRI_WORLD_PHYSICAL_TILES],
      tileSize: 256,
      maxzoom: ESRI_WORLD_PHYSICAL_MAX_ZOOM,
    },
    [TOPO_WORLD_SRC]: {
      type: 'raster',
      tiles: [ESRI_WORLD_TOPO_TILES],
      tileSize: 256,
      maxzoom: ESRI_WORLD_TOPO_MAX_ZOOM,
    },
    [TOPO_USA_SRC]: {
      type: 'raster',
      tiles: [USA_TOPO_TILES],
      tileSize: 256,
      maxzoom: USA_TOPO_TILE_MAX_ZOOM,
      bounds: USGS_TILE_BOUNDS,
    },
  };
}

function topoStackLayers(): StyleLayer[] {
  return [
    {
      id: TOPO_PHYSICAL_LAYER,
      type: 'raster',
      source: TOPO_PHYSICAL_SRC,
      minzoom: 0,
      paint: topoPhysicalPaint(),
    },
    {
      id: TOPO_WORLD_LAYER,
      type: 'raster',
      source: TOPO_WORLD_SRC,
      minzoom: 0,
      paint: topoWorldPaint(),
    },
    {
      id: TOPO_USA_LAYER,
      type: 'raster',
      source: TOPO_USA_SRC,
      minzoom: 0,
      paint: topoUsaPaint(),
    },
  ];
}

function attachTopoRasterStack(style: StyleSpec, underlay: StyleLayer[]): StyleSpec {
  style.sources = { ...(style.sources ?? {}), ...topoStackSources() };
  style.layers = [...underlay, ...topoStackLayers()];
  return style;
}

function usgsImageryRasterLayer(): StyleLayer {
  return {
    id: RASTER_ID,
    type: 'raster',
    source: RASTER_ID,
    minzoom: 5,
    paint: esriWorldImageryPaint(),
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
  style.layers = [...underlay, usgsImageryRasterLayer(), ...extraLayers];
  return style;
}

/** Topo-only fallback when OpenFreeMap fails to load. */
export function topoRasterOnlyStyle(): StyleSpec {
  return {
    version: 8,
    sources: topoStackSources(),
    layers: [
      { id: 'background', type: 'background', paint: { 'background-color': MAP_LOADING_BACKGROUND } },
      ...topoStackLayers(),
    ],
    glyphs: 'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf',
  };
}

/** USGS imagery-only fallback when OpenFreeMap fails to load (Satellite). */
export function usgsRasterOnlyStyle(tiles: string = ESRI_WORLD_IMAGERY_TILES): StyleSpec {
  return {
    version: 8,
    sources: { [RASTER_ID]: rasterSource(tiles) },
    layers: [
      { id: 'background', type: 'background', paint: { 'background-color': MAP_LOADING_BACKGROUND } },
      usgsImageryRasterLayer(),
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

  if (basemap === 'topo' || basemap === 'fishing' || basemap === 'backcountry') {
    return attachTopoRasterStack(style, quietUnderlay(style.layers ?? []));
  }

  if (basemap === 'hybrid') {
    return attachHybridRasters(style, openFreeMapUnderlay(style.layers ?? []));
  }

  const underlay = openFreeMapUnderlay(style.layers ?? []);
  return attachUsgsRaster(style, ESRI_WORLD_IMAGERY_TILES, underlay);
}

/** Imagery + quad overlay when OpenFreeMap fails to load for hybrid. */
export function hybridBasemapWithoutLabels(): StyleSpec {
  return {
    version: 8,
    sources: {
      [RASTER_ID]: rasterSource(ESRI_WORLD_IMAGERY_TILES),
      [HYBRID_QUADS_SRC]: hybridQuadSource(),
    },
    layers: [
      { id: 'background', type: 'background', paint: { 'background-color': MAP_LOADING_BACKGROUND } },
      usgsImageryRasterLayer(),
      hybridQuadOverlayLayer(),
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
function hybridQuadSource() {
  return {
    type: 'raster',
    tiles: [USA_TOPO_TILES],
    tileSize: 256,
    maxzoom: USA_TOPO_TILE_MAX_ZOOM,
    bounds: USGS_TILE_BOUNDS,
  };
}

function hybridQuadOverlayLayer(): StyleLayer {
  return {
    id: HYBRID_QUADS_LAYER,
    type: 'raster',
    source: HYBRID_QUADS_SRC,
    minzoom: 0,
    paint: {
      'raster-opacity': ['interpolate', ['linear'], ['zoom'], 11, 0, 12, 0.25],
      'raster-fade-duration': 150,
    },
  };
}

function attachHybridRasters(style: StyleSpec, baseLayers: StyleLayer[]): StyleSpec {
  style.sources = {
    ...(style.sources ?? {}),
    [RASTER_ID]: rasterSource(ESRI_WORLD_IMAGERY_TILES),
    [HYBRID_QUADS_SRC]: hybridQuadSource(),
  };
  style.layers = [...baseLayers, usgsImageryRasterLayer(), hybridQuadOverlayLayer()];
  return style;
}

function isOverlayAnchorLayer(id: string): boolean {
  return (
    id !== RASTER_ID &&
    id !== HYBRID_QUADS_LAYER &&
    !TOPO_RASTER_LAYER_IDS.has(id) &&
    !DEPTH_LAYER_IDS.has(id) &&
    !FISHING_PLACE_LAYER_IDS.has(id) &&
    !BACKCOUNTRY_LAYER_IDS.has(id)
  );
}

export function rasterBeforeLayerId(layers: LayerRef[]): string | undefined {
  return layers.find((layer) => isOverlayAnchorLayer(layer.id) && !isBasemapLayer(layer))?.id;
}

function moveTopoStackBefore(map: MlMap, before?: string): void {
  for (const id of [TOPO_PHYSICAL_LAYER, TOPO_WORLD_LAYER, TOPO_USA_LAYER]) {
    if (!map.getLayer(id)) continue;
    if (before) map.moveLayer(id, before);
    else map.moveLayer(id);
  }
}

function setLayerVisibility(map: MlMap, id: string, visibility: 'visible' | 'none'): void {
  if (!map.getLayer(id)) return;
  try {
    map.setLayoutProperty(id, 'visibility', visibility);
  } catch {
    /* layer removed while switching */
  }
}

function usesTopoRasterStack(basemap: BasemapId): boolean {
  return basemap === 'topo' || basemap === 'fishing' || basemap === 'backcountry';
}

/** Which raster stack is active — used for tests and applyBasemapOnMap. */
export function basemapRasterVisibility(basemap: BasemapId): {
  topo: boolean;
  imagery: boolean;
  hybridQuads: boolean;
  openFreeMap: boolean;
} {
  const isTopo = usesTopoRasterStack(basemap);
  return {
    topo: isTopo,
    imagery: !isTopo,
    hybridQuads: basemap === 'hybrid',
    openFreeMap: !isTopo,
  };
}

function ensureTopoStackOnMap(map: MlMap): void {
  const sources = topoStackSources();
  for (const [id, spec] of Object.entries(sources ?? {})) {
    if (!map.getSource(id)) map.addSource(id, spec as never);
  }
  for (const layer of topoStackLayers()) {
    if (!map.getLayer(layer.id)) map.addLayer(layer as never);
  }
  moveTopoStackBefore(map, rasterBeforeLayerId(map.getStyle().layers ?? []));
}

/** Registers every basemap raster stack once; toggling is done with applyBasemapOnMap. */
export function ensureAllBasemapRasterLayers(map: MlMap): void {
  ensureTopoStackOnMap(map);
  const before = rasterBeforeLayerId(map.getStyle().layers ?? []);
  if (!map.getSource(RASTER_ID)) map.addSource(RASTER_ID, rasterSource(ESRI_WORLD_IMAGERY_TILES) as never);
  if (!map.getLayer(RASTER_ID)) {
    if (before) map.addLayer(usgsImageryRasterLayer() as never, before);
    else map.addLayer(usgsImageryRasterLayer() as never);
  }
  if (!map.getSource(HYBRID_QUADS_SRC)) map.addSource(HYBRID_QUADS_SRC, hybridQuadSource() as never);
  if (!map.getLayer(HYBRID_QUADS_LAYER)) {
    if (before) map.addLayer(hybridQuadOverlayLayer() as never, before);
    else map.addLayer(hybridQuadOverlayLayer() as never);
  }
}

/**
 * Swap basemap without map.setStyle: show/hide topo vs imagery stacks and OpenFreeMap labels.
 */
export function applyBasemapOnMap(map: MlMap, basemap: BasemapId): void {
  ensureAllBasemapRasterLayers(map);
  const vis = basemapRasterVisibility(basemap);
  const before = rasterBeforeLayerId(map.getStyle().layers ?? []);

  for (const id of TOPO_RASTER_LAYER_IDS) {
    setLayerVisibility(map, id, vis.topo ? 'visible' : 'none');
  }
  setLayerVisibility(map, RASTER_ID, vis.imagery ? 'visible' : 'none');
  setLayerVisibility(map, HYBRID_QUADS_LAYER, vis.hybridQuads ? 'visible' : 'none');

  for (const layer of map.getStyle().layers ?? []) {
    const { id, type } = layer;
    if (TOPO_RASTER_LAYER_IDS.has(id) || id === RASTER_ID || id === HYBRID_QUADS_LAYER) continue;
    if (type === 'fill' || type === 'background') continue;
    if (!isBasemapLayer(layer as LayerRef)) continue;
    setLayerVisibility(map, id, vis.openFreeMap ? 'visible' : 'none');
  }
  limitVectorBasemapToWorldView(map, vis.imagery);

  if (vis.topo) {
    moveTopoStackBefore(map, before);
  } else if (basemap === 'hybrid') {
    if (before) {
      map.moveLayer(RASTER_ID, before);
      map.moveLayer(HYBRID_QUADS_LAYER, before);
    } else {
      map.moveLayer(RASTER_ID);
      map.moveLayer(HYBRID_QUADS_LAYER);
    }
  } else if (basemap === 'satellite') {
    map.moveLayer(RASTER_ID, before);
  }
}

/** Imagery covers the whole vector basemap from this zoom on, so the vector layers have nothing to draw there. */
const IMAGERY_COVERS_VECTOR_FROM_ZOOM = 5;

/**
 * Under Satellite and Hybrid the imagery sits on top of every OpenFreeMap layer from zoom 5. Stopping those layers
 * at zoom 5 keeps the map from downloading, parsing and placing labels for vector tiles nobody can see.
 * (Bannquet's own `bannquet-*` layers are not touched.)
 */
function limitVectorBasemapToWorldView(map: MlMap, imagery: boolean): void {
  for (const layer of map.getStyle().layers ?? []) {
    if (layer.type === 'background' || !isBasemapLayer(layer as LayerRef)) continue;
    if (TOPO_RASTER_LAYER_IDS.has(layer.id) || layer.id === RASTER_ID || layer.id === HYBRID_QUADS_LAYER) continue;
    const min = (layer as { minzoom?: number }).minzoom ?? 0;
    const max = (layer as { maxzoom?: number }).maxzoom ?? 24;
    try {
      map.setLayerZoomRange(layer.id, min, imagery ? Math.min(max, IMAGERY_COVERS_VECTOR_FROM_ZOOM) : max);
    } catch {
      /* layer removed while switching */
    }
  }
}

/** Ensures raster basemap layers are present when a raw OpenFreeMap style is on the map. */
export function ensureUsgsRasterOnMap(map: MlMap, basemap: BasemapId): void {
  applyBasemapOnMap(map, basemap);
}