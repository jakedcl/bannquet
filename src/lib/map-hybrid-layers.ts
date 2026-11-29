import type { LayerSpecification, StyleSpecification } from 'maplibre-gl';

const HALO_TEXT = {
  'text-color': '#f5f1e8',
  'text-halo-color': 'rgba(0,0,0,0.8)',
  'text-halo-width': 1.5,
} as const;

/** Only fills and backgrounds — the OpenFreeMap fallback outside USGS imagery bounds. */
export function hybridUnderlayLayers(style: StyleSpecification): LayerSpecification[] {
  return (style.layers ?? []).filter(
    (layer) => layer.type === 'fill' || layer.type === 'background',
  ) as LayerSpecification[];
}

/** OSM layers to keep on Hybrid: trails, water, and peak names — not roads or boundaries. */
export const HYBRID_OSM_LAYER_IDS = new Set([
  'waterway_river',
  'waterway_other',
  'road_path_pedestrian',
  'tunnel_path_pedestrian',
  'bridge_path_pedestrian',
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
    return {
      ...layer,
      paint: {
        ...(layer.paint ?? {}),
        'line-color': isWater ? 'rgba(120, 200, 255, 0.85)' : 'rgba(255, 255, 255, 0.72)',
        'line-width': isWater ? 1.25 : 0.9,
        'line-opacity': isWater ? 0.9 : 0.85,
      },
    };
  }
  if (layer.type === 'symbol') {
    return {
      ...layer,
      paint: {
        ...(layer.paint ?? {}),
        ...HALO_TEXT,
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
    minzoom: 9,
    layout: {
      'text-field': [
        'coalesce',
        ['get', 'name:latin'],
        ['get', 'name'],
        ['get', 'name_en'],
      ],
      'text-size': ['interpolate', ['linear'], ['zoom'], 9, 10, 14, 13],
      'text-font': ['Noto Sans Bold'],
      'text-anchor': 'top',
      'text-offset': [0, 0.35],
    },
    paint: HALO_TEXT,
  };
}

export const CATALOG_PEAKS_SOURCE = 'bannquet-catalog-peaks';

export function catalogPeakLayer(): LayerSpecification {
  return {
    id: 'bannquet-hybrid-catalog-peaks',
    type: 'symbol',
    source: CATALOG_PEAKS_SOURCE,
    minzoom: 7,
    layout: {
      'text-field': ['get', 'name'],
      'text-size': ['interpolate', ['linear'], ['zoom'], 7, 11, 12, 13],
      'text-font': ['Noto Sans Bold'],
      'text-variable-anchor': ['top', 'bottom', 'left', 'right'],
      'text-radial-offset': 0.4,
    },
    paint: {
      'text-color': '#fff8e8',
      'text-halo-color': 'rgba(0,0,0,0.9)',
      'text-halo-width': 2,
    },
  };
}