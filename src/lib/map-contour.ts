import mlcontour from 'maplibre-contour';
import * as maplibregl from 'maplibre-gl';
import type { LineLayerSpecification, SymbolLayerSpecification, VectorSourceSpecification } from 'maplibre-gl';

export const CONTOUR_SOURCE = 'bannquet-contours';
export const CONTOUR_LINES = 'bannquet-contour-lines';
export const CONTOUR_LABELS = 'bannquet-contour-labels';

const FEET = 3.28084;

export const CONTOUR_THRESHOLDS_FT: Record<number, [number, number]> = {
  11: [200, 1000],
  12: [100, 500],
  13: [100, 500],
  14: [50, 200],
  15: [20, 100],
};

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

export function contourLineLayer(): LineLayerSpecification {
  return {
    id: CONTOUR_LINES,
    type: 'line',
    source: CONTOUR_SOURCE,
    'source-layer': 'contours',
    layout: { 'line-join': 'round', 'line-cap': 'round' },
    paint: {
      'line-color': [
        'match',
        ['get', 'level'],
        1,
        'rgba(255, 245, 210, 0.9)',
        'rgba(255, 255, 255, 0.45)',
      ],
      'line-width': ['match', ['get', 'level'], 1, 1.25, 0.65],
    },
  };
}

export function contourLabelLayer(): SymbolLayerSpecification {
  return {
    id: CONTOUR_LABELS,
    type: 'symbol',
    source: CONTOUR_SOURCE,
    'source-layer': 'contours',
    filter: ['>', ['get', 'level'], 0],
    layout: {
      'symbol-placement': 'line',
      'text-size': 10,
      'text-font': ['Noto Sans Bold'],
      'text-field': ['concat', ['number-format', ['get', 'ele'], { 'max-fraction-digits': 0 }], "'"],
    },
    paint: {
      'text-color': '#f8f4ec',
      'text-halo-color': 'rgba(0,0,0,0.85)',
      'text-halo-width': 1.5,
    },
  };
}