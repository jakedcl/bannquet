import mlcontour from 'maplibre-contour';
import * as maplibregl from 'maplibre-gl';
import type { LineLayerSpecification, SymbolLayerSpecification, VectorSourceSpecification } from 'maplibre-gl';

export const CONTOUR_SOURCE = 'bannquet-contours';
export const CONTOUR_HALO = 'bannquet-contour-halo';
export const CONTOUR_LINES = 'bannquet-contour-lines';
export const CONTOUR_LABELS = 'bannquet-contour-labels';

const FEET = 3.28084;

/** Minor and index contour spacing in feet, thinned toward lower zoom (USGS-quad style). */
export const CONTOUR_THRESHOLDS_FT: Record<number, [number, number]> = {
  11: [200, 1000],
  12: [100, 500],
  13: [100, 200],
  14: [40, 200],
  15: [40, 200],
  16: [40, 200],
};

const CONTOUR_BROWN = '#9a7428';
const CONTOUR_INDEX = '#6f4e12';
const CONTOUR_HALO_COLOR = 'rgba(252, 246, 236, 0.72)';

type DemSource = InstanceType<typeof mlcontour.DemSource>;

let demSource: DemSource | null = null;
let demUrl: string | null = null;

export function ensureContourDem(terrainTileUrl: string): DemSource {
  if (!demSource || demUrl !== terrainTileUrl) {
    demSource = new mlcontour.DemSource({
      url: terrainTileUrl,
      encoding: 'terrarium',
      maxzoom: 15,
      worker: true,
      timeoutMs: 10_000,
    });
    demSource.setupMaplibre(maplibregl);
    demUrl = terrainTileUrl;
  }
  return demSource;
}

export function contourVectorSource(dem: DemSource): VectorSourceSpecification {
  return {
    type: 'vector',
    tiles: [
      dem.contourProtocolUrl({
        multiplier: FEET,
        thresholds: CONTOUR_THRESHOLDS_FT,
        elevationKey: 'ele',
        levelKey: 'level',
        contourLayer: 'contours',
      }),
    ],
    maxzoom: 15,
  };
}

export function contourHaloLayer(): LineLayerSpecification {
  return {
    id: CONTOUR_HALO,
    type: 'line',
    source: CONTOUR_SOURCE,
    'source-layer': 'contours',
    layout: { 'line-join': 'round', 'line-cap': 'round' },
    paint: {
      'line-color': CONTOUR_HALO_COLOR,
      'line-width': ['match', ['get', 'level'], 1, 2.6, 1.5],
      'line-opacity': 0.9,
    },
  };
}

export function contourLineLayer(): LineLayerSpecification {
  return {
    id: CONTOUR_LINES,
    type: 'line',
    source: CONTOUR_SOURCE,
    'source-layer': 'contours',
    layout: { 'line-join': 'round', 'line-cap': 'round' },
    paint: {
      'line-color': ['match', ['get', 'level'], 1, CONTOUR_INDEX, CONTOUR_BROWN],
      'line-width': ['match', ['get', 'level'], 1, 1.35, 0.75],
      'line-opacity': ['match', ['get', 'level'], 1, 0.88, 0.62],
    },
  };
}

export function contourLabelLayer(): SymbolLayerSpecification {
  return {
    id: CONTOUR_LABELS,
    type: 'symbol',
    source: CONTOUR_SOURCE,
    'source-layer': 'contours',
    minzoom: 12,
    filter: ['==', ['get', 'level'], 1],
    layout: {
      'symbol-placement': 'line',
      'symbol-spacing': 280,
      'text-size': 10,
      'text-font': ['Noto Sans Regular'],
      'text-field': ['concat', ['number-format', ['get', 'ele'], { 'max-fraction-digits': 0 }], "'"],
      'text-optional': true,
    },
    paint: {
      'text-color': '#4a3820',
      'text-halo-color': 'rgba(252, 246, 236, 0.95)',
      'text-halo-width': 1.8,
    },
  };
}