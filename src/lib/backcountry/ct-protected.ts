import {
  type ArcgisQueryTuning,
  nameFromFields,
  queryArcgisGeoJson,
} from './arcgis-geojson';
import { parseBackcountryBbox } from './parse-bbox';
import { emptyBackcountryLoad, pushFeature, type BackcountryLoadResult } from './load-result';
import type { BackcountryFeatureProperties } from './types';
import type { BackcountryLoadOptions } from './ny-dec';

/** Connecticut DEEP protected open space (2011 mapping program). */
export const CT_PROTECTED_OPEN_SPACE_URL =
  'https://services1.arcgis.com/FjPcSmEFuDYlIdKC/ArcGIS/rest/services/2011_Protected_Open_Space_Mapping/FeatureServer';

export const CT_PROTECTED_ATTRIBUTION = 'Protected open space: Connecticut DEEP';
export const CT_PROTECTED_INFO_URL = 'https://portal.ct.gov/deep/';

function boundaryFeatures(
  raw: Awaited<ReturnType<typeof queryArcgisGeoJson>>,
): GeoJSON.Feature<GeoJSON.Geometry, BackcountryFeatureProperties>[] {
  return raw.flatMap((feature) => {
    if (!feature.geometry) return [];
    const props = feature.properties ?? {};
    const objectId = String(props.OBJECTID ?? props.objectid ?? props.PAR_ID ?? '');
    return [{
      type: 'Feature' as const,
      id: `ct-boundary-${objectId}`,
      geometry: feature.geometry,
      properties: {
        kind: 'park_boundary',
        name: nameFromFields(props, ['OFFIC_NAME', 'GRANTEE', 'TOWN'], 'Protected open space'),
        source: 'ct',
        state: 'CT',
        href: CT_PROTECTED_INFO_URL,
        objectId,
      },
    }];
  });
}

export async function loadCtProtectedBackcountry(options: BackcountryLoadOptions): Promise<BackcountryLoadResult> {
  const bbox = parseBackcountryBbox(options.bbox);
  if (!bbox) return emptyBackcountryLoad();

  const result = emptyBackcountryLoad();
  if (options.zoom < 9) return result;

  const tuning: ArcgisQueryTuning = { zoom: options.zoom, bbox };
  const polygons = await queryArcgisGeoJson({
    serviceRoot: CT_PROTECTED_OPEN_SPACE_URL,
    layerId: 0,
    where: '1=1',
    outFields: 'OBJECTID,PAR_ID,OFFIC_NAME,GRANTEE,TOWN,OS_TYPE',
    tuning,
    bbox,
    resultRecordCount: 1200,
  });

  for (const feature of boundaryFeatures(polygons)) pushFeature(result, feature);

  return result;
}

/** Litchfield / northwest hills sample. */
export const CT_PROTECTED_TEST_BBOX = '-73.45,41.55,-73.10,41.85';