import {
  MA_DCR_ARCS_URL,
  MA_DCR_INFO_URL,
  MA_DCR_POINTS_URL,
  MA_OPEN_SPACE_URL,
} from './sources';
import {
  type ArcgisQueryTuning,
  nameFromFields,
  queryArcgisGeoJson,
} from './arcgis-geojson';
import { parseBackcountryBbox } from './parse-bbox';
import { emptyBackcountryLoad, pushFeature, type BackcountryLoadResult } from './load-result';
import type { BackcountryFeatureProperties, BackcountryKind } from './types';
import type { BackcountryLoadOptions } from './ny-dec';

const ARCS_ROOT = MA_DCR_ARCS_URL;
const PTS_ROOT = MA_DCR_POINTS_URL;
const OPEN_SPACE_ROOT = MA_OPEN_SPACE_URL;

const POINT_TYPES = "TYPE IN ('Parking Area','Trailhead','Vista','Shelter')";

function pointKind(type: string): BackcountryKind | null {
  switch (type) {
    case 'Parking Area':
      return 'parking';
    case 'Trailhead':
      return 'trailhead';
    case 'Vista':
      return 'vista';
    case 'Shelter':
      return 'shelter';
    default:
      return null;
  }
}

function pointFeatures(
  raw: Awaited<ReturnType<typeof queryArcgisGeoJson>>,
): GeoJSON.Feature<GeoJSON.Geometry, BackcountryFeatureProperties>[] {
  return raw.flatMap((feature) => {
    if (!feature.geometry) return [];
    const props = feature.properties ?? {};
    const type = String(props.TYPE ?? '');
    const kind = pointKind(type);
    if (!kind) return [];
    const objectId = String(props.OBJECTID ?? props.objectid ?? '');
    const fallback = type === 'Trailhead' ? 'Trailhead' : type === 'Shelter' ? 'Shelter' : 'Site';
    return [{
      type: 'Feature' as const,
      id: `ma-${kind}-${objectId}`,
      geometry: feature.geometry,
      properties: {
        kind,
        name: nameFromFields(props, ['COMMENTS', 'FORMAL_SITE_NAME', 'ALT_SITE_NAME'], fallback),
        source: 'ma',
        state: 'MA',
        href: MA_DCR_INFO_URL,
        objectId,
      },
    }];
  });
}

function trailFeatures(
  raw: Awaited<ReturnType<typeof queryArcgisGeoJson>>,
): GeoJSON.Feature<GeoJSON.Geometry, BackcountryFeatureProperties>[] {
  return raw.flatMap((feature) => {
    if (!feature.geometry) return [];
    const props = feature.properties ?? {};
    const objectId = String(props.OBJECTID ?? props.objectid ?? '');
    return [{
      type: 'Feature' as const,
      id: `ma-trail-${objectId}`,
      geometry: feature.geometry,
      properties: {
        kind: 'trail',
        name: nameFromFields(props, ['NAME'], 'Trail'),
        source: 'ma',
        state: 'MA',
        href: MA_DCR_INFO_URL,
        objectId,
      },
    }];
  });
}

function boundaryFeatures(
  raw: Awaited<ReturnType<typeof queryArcgisGeoJson>>,
): GeoJSON.Feature<GeoJSON.Geometry, BackcountryFeatureProperties>[] {
  return raw.flatMap((feature) => {
    if (!feature.geometry) return [];
    const props = feature.properties ?? {};
    const objectId = String(props.OBJECTID ?? props.objectid ?? '');
    return [{
      type: 'Feature' as const,
      id: `ma-boundary-${objectId}`,
      geometry: feature.geometry,
      properties: {
        kind: 'park_boundary',
        name: nameFromFields(props, ['SITE_NAME', 'FEE_OWNER', 'LEV_PROT'], 'DCR land'),
        source: 'ma',
        state: 'MA',
        href: MA_DCR_INFO_URL,
        objectId,
      },
    }];
  });
}

export async function loadMaBackcountry(options: BackcountryLoadOptions): Promise<BackcountryLoadResult> {
  const bbox = parseBackcountryBbox(options.bbox);
  if (!bbox) return emptyBackcountryLoad();

  const result = emptyBackcountryLoad();
  const tuning: ArcgisQueryTuning = { zoom: options.zoom, bbox };

  if (options.zoom >= 9) {
    const boundaries = await queryArcgisGeoJson({
      serviceRoot: OPEN_SPACE_ROOT,
      layerId: 0,
      where: "FEE_OWNER LIKE 'DCR%'",
      outFields: 'OBJECTID,SITE_NAME,FEE_OWNER,LEV_PROT',
      tuning,
      bbox,
      resultRecordCount: 800,
    });
    for (const feature of boundaryFeatures(boundaries)) pushFeature(result, feature);
  }

  if (options.zoom >= 10) {
    const trails = await queryArcgisGeoJson({
      serviceRoot: ARCS_ROOT,
      layerId: 0,
      where: "TYPE='Trail'",
      outFields: 'OBJECTID,NAME,TYPE',
      tuning,
      bbox,
      resultRecordCount: 2000,
    });
    for (const feature of trailFeatures(trails)) pushFeature(result, feature);
  }

  if (options.zoom >= 8) {
    const points = await queryArcgisGeoJson({
      serviceRoot: PTS_ROOT,
      layerId: 0,
      where: POINT_TYPES,
      outFields: 'OBJECTID,TYPE,COMMENTS,NUM',
      tuning,
      bbox,
    });
    for (const feature of pointFeatures(points)) pushFeature(result, feature);
  }

  return result;
}

/** Mount Greylock area. */
export const MA_GREYLOCK_TEST_BBOX = '-73.35,42.48,-73.05,42.62';

/** Blue Hills Reservation and Wachusett Mountain area (eastern MA). */
export const MA_BLUE_HILLS_WACHUSETT_TEST_BBOX = '-71.95,42.15,-70.95,42.40';