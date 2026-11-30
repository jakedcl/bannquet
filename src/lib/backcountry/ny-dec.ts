import { outsideFetch } from '@/lib/outside-fetch';
import {
  backcountryZoomBucket,
  bboxCenterLat,
  geometryPrecisionForZoom,
  halfPixelDegrees,
} from './arcgis-query';
import type { BackcountryFeatureProperties, BackcountryKind } from './types';
import { parseBackcountryBbox } from './parse-bbox';

const ROOT = 'https://gisservices.dec.ny.gov/arcgis/rest/services/dil';

export const NY_DEC_ATTRIBUTION = 'Backcountry data: NYS DEC';
export const NY_DEC_INFO_URL = 'https://www.dec.ny.gov/outdoor/recreation.html';

type LayerSpec = {
  service: string;
  layerId: number;
  kind: BackcountryKind | 'park_boundary';
  where?: string;
  nameFields: string[];
  outFields: string[];
};

const POINT_OUT = 'OBJECTID,NAME,FACILITY,DESCRIP,PHOTO_LINK';
const LINE_OUT = 'OBJECTID,NAME,FACILITY,DESCRIP';

const POINT_LAYERS: LayerSpec[] = [
  { service: 'dil_land_assets_lean_to', layerId: 0, kind: 'shelter', nameFields: ['NAME', 'FACILITY', 'DESCRIP'], outFields: POINT_OUT },
  { service: 'dil_land_assets_prm_cmp', layerId: 0, kind: 'campsite', nameFields: ['NAME', 'FACILITY', 'DESCRIP'], outFields: POINT_OUT },
  { service: 'dil_land_assets_firetower', layerId: 0, kind: 'firetower', nameFields: ['NAME', 'FACILITY', 'DESCRIP'], outFields: POINT_OUT },
  { service: 'dil_land_assets_parking', layerId: 0, kind: 'parking', nameFields: ['NAME', 'FACILITY', 'DESCRIP'], outFields: POINT_OUT },
  { service: 'dil_land_assets_scenic_vista', layerId: 0, kind: 'vista', nameFields: ['NAME', 'FACILITY', 'DESCRIP'], outFields: POINT_OUT },
];

const TRAIL_LAYER: LayerSpec = {
  service: 'dil_trails',
  layerId: 2,
  kind: 'trail',
  where: "FOOT='Y'",
  nameFields: ['NAME', 'FACILITY', 'DESCRIP'],
  outFields: LINE_OUT,
};

const BOUNDARY_LAYERS: LayerSpec[] = [
  { service: 'dil_reference', layerId: 8, kind: 'park_boundary', nameFields: ['NAME'], outFields: 'OBJECTID' },
  { service: 'dil_reference', layerId: 9, kind: 'park_boundary', nameFields: ['NAME'], outFields: 'OBJECTID' },
];

export type ArcgisQueryTuning = {
  zoom: number;
  bbox: [number, number, number, number] | null;
};

function text(value: unknown): string | null {
  return typeof value === 'string' && value.trim() ? value.trim() : null;
}

function featureName(props: Record<string, unknown>, fields: string[]): string {
  for (const field of fields) {
    const next = text(props[field]);
    if (next) return next;
  }
  const id = props.OBJECTID;
  return typeof id === 'number' || typeof id === 'string' ? `Site ${id}` : 'Backcountry feature';
}

function featureHref(props: Record<string, unknown>): string {
  return text(props.PHOTO_LINK) ?? '';
}

type GeoJsonFeature = {
  type: 'Feature';
  geometry: GeoJSON.Geometry;
  properties: Record<string, unknown>;
};

type GeoJsonCollection = {
  type: 'FeatureCollection';
  features: GeoJsonFeature[];
};

async function queryLayer(
  layer: LayerSpec,
  bbox: string | null,
  tuning: ArcgisQueryTuning,
): Promise<GeoJsonFeature[]> {
  const url = new URL(`${ROOT}/${layer.service}/MapServer/${layer.layerId}/query`);
  url.searchParams.set('f', 'geojson');
  url.searchParams.set('outSR', '4326');
  url.searchParams.set('where', layer.where ?? '1=1');
  url.searchParams.set('outFields', layer.outFields);
  url.searchParams.set('returnGeometry', 'true');
  url.searchParams.set('resultRecordCount', '1000');
  url.searchParams.set('geometryPrecision', String(geometryPrecisionForZoom(tuning.zoom)));
  const bucket = backcountryZoomBucket(tuning.zoom);
  const centerLat = tuning.bbox ? bboxCenterLat(tuning.bbox) : 43;
  const offset = halfPixelDegrees(tuning.zoom, centerLat);
  if (offset > 0) {
    url.searchParams.set('maxAllowableOffset', String(offset));
  }
  if (bbox) {
    url.searchParams.set('geometry', bbox);
    url.searchParams.set('geometryType', 'esriGeometryEnvelope');
    url.searchParams.set('inSR', '4326');
    url.searchParams.set('spatialRel', 'esriSpatialRelIntersects');
  }

  const response = await outsideFetch(url, {
    headers: { Accept: 'application/json', 'User-Agent': 'Bannquet (admin@bannquet.com)' },
  }, 15_000);
  if (!response.ok) return [];
  const body = (await response.json()) as GeoJsonCollection | { error?: unknown };
  if (!body || typeof body !== 'object' || !('features' in body) || !Array.isArray(body.features)) return [];
  return body.features;
}

function normalize(
  features: GeoJsonFeature[],
  layer: LayerSpec,
): GeoJSON.Feature<GeoJSON.Geometry, BackcountryFeatureProperties>[] {
  return features.flatMap((feature) => {
    if (!feature.geometry) return [];
    const props = feature.properties ?? {};
    const objectId = String(props.OBJECTID ?? props.FID ?? '');
    const boundaryLabel = layer.kind === 'park_boundary'
      ? (layer.layerId === 8 ? 'Adirondack Park' : 'Catskill Park')
      : null;
    return [{
      type: 'Feature' as const,
      id: `${layer.kind}-${objectId || layer.layerId}`,
      geometry: feature.geometry,
      properties: {
        kind: layer.kind,
        name: boundaryLabel ?? featureName(props, layer.nameFields),
        source: 'ny-dec',
        state: 'NY',
        href: featureHref(props),
        objectId: objectId || String(layer.layerId),
      },
    }];
  });
}

async function loadLayerFeatures(
  spec: LayerSpec,
  bbox: [number, number, number, number] | null,
  tuning: ArcgisQueryTuning,
): Promise<GeoJSON.Feature[]> {
  const bboxStr = bbox ? `${bbox[0]},${bbox[1]},${bbox[2]},${bbox[3]}` : null;
  const raw = await queryLayer(spec, bboxStr, tuning);
  return normalize(raw, spec);
}

export type NyDecLoadOptions = {
  bbox: string;
  zoom: number;
};

export type NyDecLoadResult = {
  type: 'FeatureCollection';
  features: GeoJSON.Feature[];
  counts: Record<string, number>;
};

export async function loadNyDecBackcountry(options: NyDecLoadOptions): Promise<NyDecLoadResult> {
  const bbox = parseBackcountryBbox(options.bbox);
  if (!bbox) {
    return { type: 'FeatureCollection', features: [], counts: {} };
  }

  const counts: Record<string, number> = {};
  const features: GeoJSON.Feature[] = [];
  const tuning: ArcgisQueryTuning = { zoom: options.zoom, bbox };

  const boundaries = await Promise.all(BOUNDARY_LAYERS.map((layer) => loadLayerFeatures(layer, bbox, tuning)));
  for (const part of boundaries) {
    for (const feature of part) {
      features.push(feature);
      const kind = String(feature.properties?.kind ?? 'park_boundary');
      counts[kind] = (counts[kind] ?? 0) + 1;
    }
  }

  if (options.zoom >= 8) {
    const points = await Promise.all(POINT_LAYERS.map((layer) => loadLayerFeatures(layer, bbox, tuning)));
    for (const part of points) {
      for (const feature of part) {
        features.push(feature);
        const kind = String(feature.properties?.kind ?? 'point');
        counts[kind] = (counts[kind] ?? 0) + 1;
      }
    }
  }

  if (options.zoom >= 10) {
    const trails = await loadLayerFeatures(TRAIL_LAYER, bbox, tuning);
    for (const feature of trails) {
      features.push(feature);
      counts.trail = (counts.trail ?? 0) + 1;
    }
  }

  return { type: 'FeatureCollection', features, counts };
}

/** Fixed High Peaks window for QA counts (used in tests). */
export const HIGH_PEAKS_TEST_BBOX = '-74.25,44.05,-73.75,44.35';