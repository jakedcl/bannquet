import type { LayerSpecification, StyleSpecification } from 'maplibre-gl';

const WATER_BLUE = '#2c5f8a';
const TRAIL_BROWN = '#5c4830';

/** Only fills and backgrounds — the OpenFreeMap fallback outside USGS imagery bounds. */
export function hybridUnderlayLayers(style: StyleSpecification): LayerSpecification[] {
  return (style.layers ?? []).filter(
    (layer) => layer.type === 'fill' || layer.type === 'background',
  ) as LayerSpecification[];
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
      layout: {
        ...(layer.layout ?? {}),
        'line-cap': 'round',
        'line-join': 'round',
      },
      paint: {
        ...(layer.paint ?? {}),
        'line-color': TRAIL_BROWN,
        'line-width': 0.85,
        'line-opacity': 0.75,
        'line-dasharray': [2, 1.2],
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
        'text-size': isWater ? 11 : 10,
      },
      paint: {
        ...(layer.paint ?? {}),
        'text-color': isWater ? WATER_BLUE : '#1c1c1c',
        'text-halo-color': 'rgba(248, 244, 236, 0.9)',
        'text-halo-width': 1.2,
        'text-opacity': 0.95,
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
      'text-size': ['interpolate', ['linear'], ['zoom'], 11, 10, 14, 12],
      'text-font': ['Noto Sans Bold'],
      'text-anchor': 'top',
      'text-offset': [0, 0.3],
    },
    paint: {
      'text-color': '#1a1a1a',
      'text-halo-color': 'rgba(248, 244, 236, 0.92)',
      'text-halo-width': 1.5,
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
      'text-size': ['interpolate', ['linear'], ['zoom'], 8, 10, 13, 12],
      'text-font': ['Noto Sans Bold'],
      'text-variable-anchor': ['top', 'bottom', 'left', 'right'],
      'text-radial-offset': 0.35,
    },
    paint: {
      'text-color': '#1a1a1a',
      'text-halo-color': 'rgba(248, 244, 236, 0.92)',
      'text-halo-width': 1.5,
    },
  };
}