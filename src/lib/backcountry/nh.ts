import {
  NH_DESC_FIRE_TOWERS_URL,
  NH_DESC_INFO_URL,
  NH_GRANIT_INFO_URL,
  NH_GRANIT_URL,
} from './sources';
import {
  type ArcgisQueryTuning,
  nameFromFields,
  queryArcgisGeoJson,
  textProp,
} from './arcgis-geojson';
import { parseBackcountryBbox } from './parse-bbox';
import { emptyBackcountryLoad, pushFeature, type BackcountryLoadResult } from './load-result';
import type { BackcountryFeatureProperties, BackcountryKind } from './types';
import type { BackcountryLoadOptions } from './ny-dec';

const POINT_KIND: Record<string, BackcountryKind> = {
  Trailhead: 'trailhead',
  Parking: 'parking',
  Shelter: 'shelter',
  'Hut/Lodge/Cabin': 'hut',
  'Lookout Tower': 'firetower',
  'Wildlife Viewing': 'vista',
};

const POINT_TYPES = Object.keys(POINT_KIND).map((t) => `'${t.replace(/'/g, "''")}'`).join(',');

function granitPointKind(type: string, name: string): BackcountryKind | null {
  const mapped = POINT_KIND[type];
  if (!mapped) return null;
  if (mapped === 'shelter' && /lodge|hut|cabin/i.test(name)) return 'hut';
  return mapped;
}

function pointFeatures(
  raw: Awaited<ReturnType<typeof queryArcgisGeoJson>>,
): GeoJSON.Feature<GeoJSON.Geometry, BackcountryFeatureProperties>[] {
  return raw.flatMap((feature) => {
    if (!feature.geometry) return [];
    const props = feature.properties ?? {};
    const type = String(props.type ?? '');
    const name = nameFromFields(props, ['poiname', 'NAME'], 'Site');
    const kind = granitPointKind(type, name);
    if (!kind) return [];
    const objectId = String(props.objectid ?? props.objectid_1 ?? '');
    const href = textProp(props.mapurl) ?? NH_GRANIT_INFO_URL;
    return [{
      type: 'Feature' as const,
      id: `nh-${kind}-${objectId}`,
      geometry: feature.geometry,
      properties: {
        kind,
        name,
        source: 'nh',
        state: 'NH',
        href,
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
    const objectId = String(props.objectid ?? '');
    const name = nameFromFields(props, ['trailname', 'alias1', 'alias2'], 'Trail');
    const href = textProp(props.mapurl) ?? NH_GRANIT_INFO_URL;
    return [{
      type: 'Feature' as const,
      id: `nh-trail-${objectId}`,
      geometry: feature.geometry,
      properties: {
        kind: 'trail',
        name,
        source: 'nh',
        state: 'NH',
        href,
        objectId,
      },
    }];
  });
}

function fireTowerFeatures(
  raw: Awaited<ReturnType<typeof queryArcgisGeoJson>>,
): GeoJSON.Feature<GeoJSON.Geometry, BackcountryFeatureProperties>[] {
  return raw.flatMap((feature) => {
    if (!feature.geometry) return [];
    const props = feature.properties ?? {};
    const objectId = String(props.OBJECTID ?? props.POINTID ?? '');
    const name = nameFromFields(props, ['NAME', 'TOWNNAME'], 'Fire tower');
    return [{
      type: 'Feature' as const,
      id: `nh-firetower-${objectId}`,
      geometry: feature.geometry,
      properties: {
        kind: 'firetower',
        name,
        source: 'nh',
        state: 'NH',
        href: NH_DESC_INFO_URL,
        objectId,
      },
    }];
  });
}

export async function loadNhBackcountry(options: BackcountryLoadOptions): Promise<BackcountryLoadResult> {
  const bbox = parseBackcountryBbox(options.bbox);
  if (!bbox) return emptyBackcountryLoad();

  const result = emptyBackcountryLoad();
  const tuning: ArcgisQueryTuning = { zoom: options.zoom, bbox };

  if (options.zoom >= 10) {
    const trails = await queryArcgisGeoJson({
      serviceRoot: NH_GRANIT_URL,
      layerId: 2,
      where: "hiking='Y'",
      outFields: 'objectid,trailname,alias1,alias2,mapurl',
      tuning,
      bbox,
    });
    for (const feature of trailFeatures(trails)) pushFeature(result, feature);
  }

  if (options.zoom >= 8) {
    const [points, towers] = await Promise.all([
      queryArcgisGeoJson({
        serviceRoot: NH_GRANIT_URL,
        layerId: 1,
        where: `type IN (${POINT_TYPES})`,
        outFields: 'objectid,poiname,type',
        tuning,
        bbox,
      }),
      queryArcgisGeoJson({
        serviceRoot: NH_DESC_FIRE_TOWERS_URL,
        layerId: 1,
        where: '1=1',
        outFields: 'OBJECTID,POINTID,NAME,TOWNNAME',
        tuning,
        bbox,
      }),
    ]);
    for (const feature of pointFeatures(points)) pushFeature(result, feature);
    for (const feature of fireTowerFeatures(towers)) pushFeature(result, feature);
  }

  return result;
}

/** Presidential Range / Franconia-Notch window. */
export const NH_PRESIDENTIALS_TEST_BBOX = '-71.35,44.15,-71.05,44.45';