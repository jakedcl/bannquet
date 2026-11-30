import type { LayerSpecification, StyleSpecification } from 'maplibre-gl';
import { MAP_LOADING_BACKGROUND } from './map';

const WATER_BLUE = '#1a4f78';
/** Land/water fills and paper background under USGS imagery (global fallback). */
export function hybridUnderlayLayers(style: StyleSpecification): LayerSpecification[] {
  return (style.layers ?? [])
    .filter((layer) => layer.type === 'fill' || layer.type === 'background')
    .map((layer) => {
      const copy = structuredClone(layer) as LayerSpecification;
      if (copy.type === 'background') {
        copy.paint = { ...(copy.paint ?? {}), 'background-color': MAP_LOADING_BACKGROUND };
      }
      return copy;
    }) as LayerSpecification[];
}

/** Trails, streams, and water names only. */
export const HYBRID_OSM_LAYER_IDS = new Set([
  'waterway_river',
  'waterway_other',
  'road_path_pedestrian',
  'water_name_point_label',
  'water_name_line_label',
  'waterway_line_label',
  'highway-name-path',
]);

export function hybridTrailLayer(source: string): LayerSpecification {
  return {
    id: 'bannquet-hybrid-trails',
    type: 'line',
    source,
    'source-layer': 'transportation',
    minzoom: 8,
    filter: [
      'all',
      ['match', ['geometry-type'], ['LineString', 'MultiLineString'], true, false],
      ['match', ['get', 'brunnel'], ['bridge', 'tunnel'], false, true],
      [
        'any',
        [
          'match',
          ['get', 'class'],
          ['path', 'track', 'footway', 'pedestrian', 'steps', 'bridleway'],
          true,
          false,
        ],
        [
          'match',
          ['get', 'subclass'],
          ['hiking', 'mountain_hiking', 'footway', 'path', 'walking'],
          true,
          false,
        ],
      ],
    ],
    layout: { 'line-cap': 'round', 'line-join': 'round' },
    paint: {
      'line-color': '#fff6e8',
      'line-width': ['interpolate', ['linear'], ['zoom'], 8, 0.85, 13, 1.35, 15, 1.6],
      'line-opacity': 0.92,
      'line-dasharray': [2.5, 1.2],
    },
  };
}

export function pickHybridOsmLayers(style: StyleSpecification): LayerSpecification[] {
  return (style.layers ?? [])
    .filter((layer) => HYBRID_OSM_LAYER_IDS.has(layer.id))
    .map((layer) => rethemeHybridVectorLayer(structuredClone(layer) as LayerSpecification));
}

function rethemeHybridVectorLayer(layer: LayerSpecification): LayerSpecification {
  if (layer.type === 'line') {
    const isWater = layer.id.startsWith('waterway');
    if (isWater) {
      return {
        ...layer,
        paint: {
          ...(layer.paint ?? {}),
          'line-color': WATER_BLUE,
          'line-width': 1.1,
          'line-opacity': 0.65,
        },
      };
    }
    return {
      ...layer,
      minzoom: Math.min((layer as { minzoom?: number }).minzoom ?? 0, 8),
      layout: {
        ...(layer.layout ?? {}),
        'line-cap': 'round',
        'line-join': 'round',
      },
      paint: {
        ...(layer.paint ?? {}),
        'line-color': '#fff6e8',
        'line-width': ['interpolate', ['linear'], ['zoom'], 8, 0.85, 13, 1.35, 15, 1.6],
        'line-opacity': 0.92,
        'line-dasharray': [2.5, 1.2],
      },
    };
  }
  if (layer.type === 'symbol') {
    const isWater =
      layer.id.startsWith('water') || layer.id.includes('waterway') || layer.id.includes('water_name');
    return {
      ...layer,
      minzoom: Math.max((layer as { minzoom?: number }).minzoom ?? 0, 9),
      layout: {
        ...(layer.layout ?? {}),
        'text-font': isWater ? ['Noto Sans Italic'] : ['Noto Sans Regular'],
        'text-size': isWater
          ? (['interpolate', ['linear'], ['zoom'], 10, 13, 13, 15, 15, 16] as const)
          : (['interpolate', ['linear'], ['zoom'], 11, 11, 14, 13] as const),
        'text-optional': true,
        'text-allow-overlap': isWater,
      },
      paint: {
        ...(layer.paint ?? {}),
        'text-color': isWater ? WATER_BLUE : '#141414',
        'text-halo-color': 'rgba(255, 252, 245, 0.98)',
        'text-halo-width': isWater ? 2.5 : 2,
        'text-opacity': 1,
      },
    };
  }
  return layer;
}

export function osmMountainPeakLayer(source: string): LayerSpecification {
  return {
    id: 'bannquet-hybrid-osm-peaks',
    type: 'symbol',
    source,
    'source-layer': 'mountain_peak',
    minzoom: 11,
    layout: {
      'text-field': [
        'case',
        ['!=', ['get', 'ele_ft'], null],
        [
          'concat',
          ['coalesce', ['get', 'name:latin'], ['get', 'name'], ['get', 'name_en']],
          ' ',
          ['to-string', ['get', 'ele_ft']],
          "'",
        ],
        ['coalesce', ['get', 'name:latin'], ['get', 'name'], ['get', 'name_en']],
      ],
      'text-size': ['interpolate', ['linear'], ['zoom'], 11, 11, 13, 13, 15, 15],
      'text-font': ['Noto Sans Bold'],
      'text-anchor': 'top',
      'text-offset': [0, 0.3],
      'text-optional': true,
    },
    paint: {
      'text-color': '#141414',
      'text-halo-color': 'rgba(252, 246, 236, 0.96)',
      'text-halo-width': 2.2,
    },
  };
}

export const CATALOG_PEAKS_SOURCE = 'bannquet-catalog-peaks';

export function catalogPeakLayer(): LayerSpecification {
  return {
    id: 'bannquet-hybrid-catalog-peaks',
    type: 'symbol',
    source: CATALOG_PEAKS_SOURCE,
    minzoom: 8,
    layout: {
      'text-field': [
        'case',
        ['!=', ['get', 'elevFt'], null],
        ['concat', ['get', 'name'], ' ', ['to-string', ['get', 'elevFt']], "'"],
        ['get', 'name'],
      ],
      'text-size': ['interpolate', ['linear'], ['zoom'], 8, 10, 13, 13, 15, 15],
      'text-font': ['Noto Sans Bold'],
      'text-variable-anchor': ['top', 'bottom', 'left', 'right'],
      'text-radial-offset': 0.35,
      'text-optional': true,
    },
    paint: {
      'text-color': '#141414',
      'text-halo-color': 'rgba(252, 246, 236, 0.96)',
      'text-halo-width': 2.2,
    },
  };
}