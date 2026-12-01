import { outsideFetch } from '@/lib/outside-fetch';
import {
  bboxCenterLat,
  geometryPrecisionForZoom,
  halfPixelDegrees,
} from './arcgis-query';

export type ArcgisQueryTuning = {
  zoom: number;
  bbox: [number, number, number, number] | null;
  /** Multiply the default maxAllowableOffset (e.g. 3 for a statewide viewport at z11). */
  offsetScale?: number;
};

type GeoJsonFeature = {
  type: 'Feature';
  geometry: GeoJSON.Geometry;
  properties: Record<string, unknown>;
};

type GeoJsonCollection = {
  type: 'FeatureCollection';
  features: GeoJsonFeature[];
};

export type ArcgisLayerQuery = {
  /** Base URL ending in MapServer or FeatureServer (no trailing layer id). */
  serviceRoot: string;
  layerId: number;
  where: string;
  outFields: string;
  tuning: ArcgisQueryTuning;
  bbox: [number, number, number, number] | null;
  resultRecordCount?: number;
  /** Some VT MapServer layers error on resultRecordCount. */
  omitResultRecordCount?: boolean;
  /** Throw when the host fails, instead of returning an empty list, so callers can avoid caching an outage. */
  throwOnError?: boolean;
};

export async function queryArcgisGeoJson(layer: ArcgisLayerQuery): Promise<GeoJsonFeature[]> {
  const url = new URL(`${layer.serviceRoot}/${layer.layerId}/query`);
  url.searchParams.set('f', 'geojson');
  url.searchParams.set('outSR', '4326');
  url.searchParams.set('where', layer.where);
  url.searchParams.set('outFields', layer.outFields);
  url.searchParams.set('returnGeometry', 'true');
  if (!layer.omitResultRecordCount) {
    url.searchParams.set('resultRecordCount', String(layer.resultRecordCount ?? 2000));
  }
  url.searchParams.set('geometryPrecision', String(geometryPrecisionForZoom(layer.tuning.zoom)));
  const centerLat = layer.bbox ? bboxCenterLat(layer.bbox) : 44;
  const offset = halfPixelDegrees(layer.tuning.zoom, centerLat) * (layer.tuning.offsetScale ?? 1);
  if (offset > 0) {
    url.searchParams.set('maxAllowableOffset', String(offset));
  }
  if (layer.bbox) {
    const [w, s, e, n] = layer.bbox;
    url.searchParams.set('geometry', `${w},${s},${e},${n}`);
    url.searchParams.set('geometryType', 'esriGeometryEnvelope');
    url.searchParams.set('inSR', '4326');
    url.searchParams.set('spatialRel', 'esriSpatialRelIntersects');
  }

  const response = await outsideFetch(
    url,
    { headers: { Accept: 'application/json', 'User-Agent': 'Bannquet (admin@bannquet.com)' } },
    20_000,
  );
  if (!response.ok) {
    if (layer.throwOnError) throw new Error(`ArcGIS ${response.status} for layer ${layer.layerId}`);
    return [];
  }
  const body = (await response.json()) as GeoJsonCollection | { error?: unknown };
  if (!body || typeof body !== 'object' || !('features' in body) || !Array.isArray(body.features)) {
    if (layer.throwOnError) throw new Error(`ArcGIS returned no features for layer ${layer.layerId}`);
    return [];
  }
  return body.features;
}

export function textProp(value: unknown): string | null {
  return typeof value === 'string' && value.trim() ? value.trim() : null;
}

export function propByFieldName(props: Record<string, unknown>, field: string): unknown {
  if (field in props) return props[field];
  const qualified = Object.keys(props).find((key) => key === field || key.endsWith(`.${field}`));
  return qualified ? props[qualified] : undefined;
}

export function nameFromFields(props: Record<string, unknown>, fields: string[], fallback: string): string {
  for (const field of fields) {
    const next = textProp(propByFieldName(props, field));
    if (next) return next;
  }
  const id = propByFieldName(props, 'OBJECTID') ?? propByFieldName(props, 'OID') ?? props.objectid;
  return typeof id === 'number' || typeof id === 'string' ? `${fallback} ${id}` : fallback;
}