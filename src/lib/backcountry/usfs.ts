import { USFS_INFO_URL, USFS_RECREATION_URL, USFS_TRAILS_URL } from './sources';
import {
  type ArcgisQueryTuning,
  nameFromFields,
  queryArcgisGeoJson,
} from './arcgis-geojson';
import { parseBackcountryBbox } from './parse-bbox';
import { emptyBackcountryLoad, pushFeature, type BackcountryLoadResult } from './load-result';
import type { BackcountryFeatureProperties, BackcountryKind } from './types';
import type { BackcountryLoadOptions } from './ny-dec';

const FOREST_FILTER = "security_id IN ('0922','0920')";
const TRAIL_WHERE = `${FOREST_FILTER} AND (terra_motorized='N' OR terra_motorized IS NULL)`;

const SITE_KIND: Record<string, BackcountryKind> = {
  TRAILHEAD: 'trailhead',
  CAMPGROUND: 'campsite',
  'CAMPING AREA': 'campsite',
  'OBSERVATION SITE': 'vista',
  'LOOKOUT/CABIN': 'firetower',
};

const REC_WHERE = `${FOREST_FILTER} AND site_type IN ('TRAILHEAD','CAMPGROUND','CAMPING AREA','OBSERVATION SITE','LOOKOUT/CABIN')`;

function trailFeatures(
  raw: Awaited<ReturnType<typeof queryArcgisGeoJson>>,
): GeoJSON.Feature<GeoJSON.Geometry, BackcountryFeatureProperties>[] {
  return raw.flatMap((feature) => {
    if (!feature.geometry) return [];
    const props = feature.properties ?? {};
    const objectId = String(props.objectid ?? props.OBJECTID ?? '');
    return [{
      type: 'Feature' as const,
      id: `usfs-trail-${objectId}`,
      geometry: feature.geometry,
      properties: {
        kind: 'trail' as const,
        name: nameFromFields(props, ['trail_name', 'TRAIL_NAME'], 'Trail'),
        source: 'usfs',
        state: props.security_id === '0920' ? 'VT' : 'NH',
        href: USFS_INFO_URL,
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
    const siteType = String(props.site_type ?? '').toUpperCase();
    const kind = SITE_KIND[siteType];
    if (!kind) return [];
    const objectId = String(props.site_id ?? props.objectid ?? props.OBJECTID ?? '');
    return [{
      type: 'Feature' as const,
      id: `usfs-${kind}-${objectId}`,
      geometry: feature.geometry,
      properties: {
        kind,
        name: nameFromFields(props, ['public_site_name', 'site_name'], 'Recreation site'),
        source: 'usfs',
        state: props.security_id === '0920' ? 'VT' : 'NH',
        href: USFS_INFO_URL,
        objectId,
      },
    }];
  });
}

export async function loadUsfsBackcountry(options: BackcountryLoadOptions): Promise<BackcountryLoadResult> {
  const bbox = parseBackcountryBbox(options.bbox);
  if (!bbox) return emptyBackcountryLoad();

  const result = emptyBackcountryLoad();
  const tuning: ArcgisQueryTuning = { zoom: options.zoom, bbox };

  if (options.zoom >= 10) {
    const trails = await queryArcgisGeoJson({
      serviceRoot: USFS_TRAILS_URL,
      layerId: 0,
      where: TRAIL_WHERE,
      outFields: 'objectid,trail_name,security_id',
      tuning,
      bbox,
    });
    for (const feature of trailFeatures(trails)) pushFeature(result, feature);
  }

  if (options.zoom >= 8) {
    const sites = await queryArcgisGeoJson({
      serviceRoot: USFS_RECREATION_URL,
      layerId: 0,
      where: REC_WHERE,
      outFields: 'objectid,site_id,site_name,public_site_name,site_type,security_id',
      tuning,
      bbox,
    });
    for (const feature of recFeatures(sites)) pushFeature(result, feature);
  }

  return result;
}