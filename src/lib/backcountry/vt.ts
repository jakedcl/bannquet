import { VT_ANR_ATLAS_URL, VT_ANR_INFO_URL } from './sources';
import {
  type ArcgisQueryTuning,
  nameFromFields,
  queryArcgisGeoJson,
} from './arcgis-geojson';
import { parseBackcountryBbox } from './parse-bbox';
import { emptyBackcountryLoad, pushFeature, type BackcountryLoadResult } from './load-result';
import type { BackcountryFeatureProperties, BackcountryKind } from './types';
import type { BackcountryLoadOptions } from './ny-dec';

const HIKE_TRAIL_WHERE = "RouteType='Trail' AND (Designed_Use='HIKE' OR Designed_Use IS NULL)";
const REC_WHERE =
  "SType IN ('Trailhead','Trail Shelter','Vista','Lookout Tower')";

function siteKind(stype: string, name: string): BackcountryKind | null {
  switch (stype) {
    case 'Trailhead':
      return 'trailhead';
    case 'Trail Shelter':
      return /lodge|hut|cabin/i.test(name) ? 'hut' : 'shelter';
    case 'Vista':
      return 'vista';
    case 'Lookout Tower':
      return 'firetower';
    default:
      return null;
  }
}

function polygonCentroid(geometry: GeoJSON.Geometry): GeoJSON.Point | null {
  if (geometry.type === 'Polygon') {
    const ring = geometry.coordinates[0];
    if (!ring?.length) return null;
    let lng = 0;
    let lat = 0;
    const n = ring.length - 1;
    if (n <= 0) return null;
    for (let i = 0; i < n; i++) {
      lng += ring[i]![0]!;
      lat += ring[i]![1]!;
    }
    return { type: 'Point', coordinates: [lng / n, lat / n] };
  }
  if (geometry.type === 'MultiPolygon') {
    const first = geometry.coordinates[0];
    if (!first) return null;
    return polygonCentroid({ type: 'Polygon', coordinates: first });
  }
  return null;
}

function trailFeatures(
  raw: Awaited<ReturnType<typeof queryArcgisGeoJson>>,
): GeoJSON.Feature<GeoJSON.Geometry, BackcountryFeatureProperties>[] {
  return raw.flatMap((feature) => {
    if (!feature.geometry) return [];
    const props = feature.properties ?? {};
    const objectId = String(props.OBJECTID ?? '');
    return [{
      type: 'Feature' as const,
      id: `vt-trail-${objectId}`,
      geometry: feature.geometry,
      properties: {
        kind: 'trail',
        name: nameFromFields(props, ['TrailName', 'RoadName'], 'Trail'),
        source: 'vt',
        state: 'VT',
        href: VT_ANR_INFO_URL,
        objectId,
      },
    }];
  });
}

function recFeatures(
  raw: Awaited<ReturnType<typeof queryArcgisGeoJson>>,
): GeoJSON.Feature<GeoJSON.Geometry, BackcountryFeatureProperties>[] {
  return raw.flatMap((feature) => {
    if (!feature.geometry) return [];
    const props = feature.properties ?? {};
    const stype = String(props.SType ?? '');
    const name = nameFromFields(props, ['Name'], 'Site');
    const kind = siteKind(stype, name);
    if (!kind) return [];
    const objectId = String(props.OBJECTID ?? '');
    return [{
      type: 'Feature' as const,
      id: `vt-${kind}-${objectId}`,
      geometry: feature.geometry,
      properties: {
        kind,
        name,
        source: 'vt',
        state: 'VT',
        href: VT_ANR_INFO_URL,
        objectId,
      },
    }];
  });
}

function parkingFeatures(
  raw: Awaited<ReturnType<typeof queryArcgisGeoJson>>,
): GeoJSON.Feature<GeoJSON.Geometry, BackcountryFeatureProperties>[] {
  return raw.flatMap((feature) => {
    if (!feature.geometry) return [];
    const props = feature.properties ?? {};
    const objectId = String(props.OBJECTID ?? '');
    return [{
      type: 'Feature' as const,
      id: `vt-parking-${objectId}`,
      geometry: feature.geometry,
      properties: {
        kind: 'parking',
        name: nameFromFields(props, ['Name'], 'Parking'),
        source: 'vt',
        state: 'VT',
        href: VT_ANR_INFO_URL,
        objectId,
      },
    }];
  });
}

function managedLandFeatures(
  raw: Awaited<ReturnType<typeof queryArcgisGeoJson>>,
): GeoJSON.Feature<GeoJSON.Geometry, BackcountryFeatureProperties>[] {
  return raw.flatMap((feature) => {
    if (!feature.geometry) return [];
    const props = feature.properties ?? {};
    const objectId = String(props.OBJECTID ?? '');
    return [{
      type: 'Feature' as const,
      id: `vt-boundary-${objectId}`,
      geometry: feature.geometry,
      properties: {
        kind: 'park_boundary',
        name: nameFromFields(props, ['ANRUnit', 'ANRUnitType', 'ANRDept'], 'VT managed land'),
        source: 'vt',
        state: 'VT',
        href: VT_ANR_INFO_URL,
        objectId,
      },
    }];
  });
}

function primitiveCampFeatures(
  raw: Awaited<ReturnType<typeof queryArcgisGeoJson>>,
): GeoJSON.Feature<GeoJSON.Geometry, BackcountryFeatureProperties>[] {
  return raw.flatMap((feature) => {
    if (!feature.geometry) return [];
    const centroid = polygonCentroid(feature.geometry);
    if (!centroid) return [];
    const props = feature.properties ?? {};
    const objectId = String(props.OBJECTID ?? '');
    return [{
      type: 'Feature' as const,
      id: `vt-campsite-${objectId}`,
      geometry: centroid,
      properties: {
        kind: 'campsite',
        name: nameFromFields(props, ['ANRUnit', 'Notes'], 'Primitive camping'),
        source: 'vt',
        state: 'VT',
        href: VT_ANR_INFO_URL,
        objectId,
      },
    }];
  });
}

export async function loadVtBackcountry(options: BackcountryLoadOptions): Promise<BackcountryLoadResult> {
  const bbox = parseBackcountryBbox(options.bbox);
  if (!bbox) return emptyBackcountryLoad();

  const result = emptyBackcountryLoad();
  const tuning: ArcgisQueryTuning = { zoom: options.zoom, bbox };

  if (options.zoom >= 9) {
    const managed = await queryArcgisGeoJson({
      serviceRoot: VT_ANR_ATLAS_URL,
      layerId: 32,
      where: '1=1',
      outFields: 'OBJECTID,ANRDept,ANRUnit,ANRUnitType',
      tuning,
      bbox,
      resultRecordCount: 800,
    });
    for (const feature of managedLandFeatures(managed)) pushFeature(result, feature);
  }

  if (options.zoom >= 10) {
    const trails = await queryArcgisGeoJson({
      serviceRoot: VT_ANR_ATLAS_URL,
      layerId: 3,
      where: HIKE_TRAIL_WHERE,
      outFields: 'OBJECTID,TrailName,RoadName,Designed_Use',
      tuning,
      bbox,
    });
    for (const feature of trailFeatures(trails)) pushFeature(result, feature);
  }

  if (options.zoom >= 8) {
    const [rec, parking, primitive] = await Promise.all([
      queryArcgisGeoJson({
        serviceRoot: VT_ANR_ATLAS_URL,
        layerId: 2,
        where: REC_WHERE,
        outFields: 'OBJECTID,Name,SType',
        tuning,
        bbox,
      }),
      queryArcgisGeoJson({
        serviceRoot: VT_ANR_ATLAS_URL,
        layerId: 23,
        where: '1=1',
        outFields: 'OBJECTID,Name',
        tuning,
        bbox,
      }),
      queryArcgisGeoJson({
        serviceRoot: VT_ANR_ATLAS_URL,
        layerId: 22,
        where: '1=1',
        outFields: 'OBJECTID,ANRUnit,Notes',
        tuning,
        bbox,
      }),
    ]);
    for (const feature of recFeatures(rec)) pushFeature(result, feature);
    for (const feature of parkingFeatures(parking)) pushFeature(result, feature);
    for (const feature of primitiveCampFeatures(primitive)) pushFeature(result, feature);
  }

  return result;
}

/** Camel's Hump / Mt Mansfield area. */
export const VT_GREEN_MOUNTAINS_TEST_BBOX = '-72.95,44.22,-72.75,44.48';