import {
  type ArcgisQueryTuning,
  nameFromFields,
  queryArcgisGeoJson,
  textProp,
} from './arcgis-geojson';
import type { BackcountryFeatureProperties, BackcountryKind } from './types';
import { parseBackcountryBbox } from './parse-bbox';
import { emptyBackcountryLoad, pushFeature, type BackcountryLoadResult } from './load-result';

const ROOT = 'https://gisservices.dec.ny.gov/arcgis/rest/services/dil';

export const NY_DEC_ATTRIBUTION = 'Trails & facilities: NYS DEC';
export const NY_DEC_INFO_URL = 'https://www.dec.ny.gov/outdoor/recreation.html';

type LayerSpec = {
  layerId: number;
  kind: BackcountryKind | 'park_boundary';
  where?: string;
  nameFields: string[];
  outFields: string;
  service: string;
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
  where: "FOOT IN ('Y','M')",
  nameFields: ['NAME', 'FACILITY', 'DESCRIP'],
  outFields: LINE_OUT,
};

const BOUNDARY_LAYERS: LayerSpec[] = [
  { service: 'dil_reference', layerId: 8, kind: 'park_boundary', nameFields: ['NAME'], outFields: 'OBJECTID' },
  { service: 'dil_reference', layerId: 9, kind: 'park_boundary', nameFields: ['NAME'], outFields: 'OBJECTID' },
];

function featureHref(props: Record<string, unknown>): string {
  return textProp(props.PHOTO_LINK) ?? '';
}

function accessKindFromFacility(facility: string): BackcountryKind {
  const value = facility.toLowerCase();
  if (value.includes('trailhead')) return 'trailhead';
  return 'parking';
}

function normalize(
  features: Awaited<ReturnType<typeof queryArcgisGeoJson>>,
  layer: LayerSpec,
): GeoJSON.Feature<GeoJSON.Geometry, BackcountryFeatureProperties>[] {
  return features.flatMap((feature) => {
    if (!feature.geometry) return [];
    const props = feature.properties ?? {};
    const objectId = String(props.OBJECTID ?? props.FID ?? '');
    const boundaryLabel = layer.kind === 'park_boundary'
      ? (layer.layerId === 8 ? 'Adirondack Park' : 'Catskill Park')
      : null;
    const pointKind: BackcountryKind | 'park_boundary' = layer.kind === 'parking'
      ? accessKindFromFacility(textProp(props.FACILITY) ?? textProp(props.DESCRIP) ?? '')
      : layer.kind;
    return [{
      type: 'Feature' as const,
      id: `ny-dec-${pointKind}-${layer.layerId}-${objectId || layer.layerId}`,
      geometry: feature.geometry,
      properties: {
        kind: pointKind,
        name: boundaryLabel ?? nameFromFields(props, layer.nameFields, 'Site'),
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
): Promise<GeoJSON.Feature<GeoJSON.Geometry, BackcountryFeatureProperties>[]> {
  const raw = await queryArcgisGeoJson({
    serviceRoot: `${ROOT}/${spec.service}/MapServer`,
    layerId: spec.layerId,
    where: spec.where ?? '1=1',
    outFields: spec.outFields,
    tuning,
    bbox,
  });
  return normalize(raw, spec);
}

export type BackcountryLoadOptions = {
  bbox: string;
  zoom: number;
};

export async function loadNyDecBackcountry(options: BackcountryLoadOptions): Promise<BackcountryLoadResult> {
  const bbox = parseBackcountryBbox(options.bbox);
  if (!bbox) return emptyBackcountryLoad();

  const result = emptyBackcountryLoad();
  const tuning: ArcgisQueryTuning = { zoom: options.zoom, bbox };

  const boundaries = await Promise.all(BOUNDARY_LAYERS.map((layer) => loadLayerFeatures(layer, bbox, tuning)));
  for (const part of boundaries) {
    for (const feature of part) pushFeature(result, feature);
  }

  if (options.zoom >= 8) {
    const points = await Promise.all(POINT_LAYERS.map((layer) => loadLayerFeatures(layer, bbox, tuning)));
    for (const part of points) {
      for (const feature of part) pushFeature(result, feature);
    }
  }

  if (options.zoom >= 10) {
    const trails = await loadLayerFeatures(TRAIL_LAYER, bbox, tuning);
    for (const feature of trails) pushFeature(result, feature);
  }

  return result;
}

/** Fixed High Peaks window for QA counts (used in tests). */
export const HIGH_PEAKS_TEST_BBOX = '-74.25,44.05,-73.75,44.35';