import {
  type ArcgisQueryTuning,
  nameFromFields,
  queryArcgisGeoJson,
} from './arcgis-geojson';
import { parseBackcountryBbox } from './parse-bbox';
import { emptyBackcountryLoad, pushFeature, type BackcountryLoadResult } from './load-result';
import type { BackcountryFeatureProperties } from './types';
import type { BackcountryLoadOptions } from './ny-dec';

export const PA_DCNR_FORESTS_URL =
  'https://gis.dcnr.pa.gov/dcnrbsc/rest/services/Forestry/BOF_StateForests/FeatureServer';

export const PA_DCNR_ATTRIBUTION = 'State forest boundaries: PA DCNR Bureau of Forestry';
export const PA_DCNR_INFO_URL = 'https://www.pa.gov/agencies/dcnr.html';

function boundaryFeatures(
  raw: Awaited<ReturnType<typeof queryArcgisGeoJson>>,
): GeoJSON.Feature<GeoJSON.Geometry, BackcountryFeatureProperties>[] {
  return raw.flatMap((feature) => {
    if (!feature.geometry) return [];
    const props = feature.properties ?? {};
    const objectId = String(props.OBJECTID ?? props.objectid ?? '');
    return [{
      type: 'Feature' as const,
      id: `pa-boundary-${objectId}`,
      geometry: feature.geometry,
      properties: {
        kind: 'park_boundary',
        name: nameFromFields(props, ['SF_Name', 'DistrictName', 'StParkName'], 'PA public land'),
        source: 'pa-dcnr',
        state: 'PA',
        href: PA_DCNR_INFO_URL,
        objectId,
      },
    }];
  });
}

export async function loadPaDcnrBackcountry(options: BackcountryLoadOptions): Promise<BackcountryLoadResult> {
  const bbox = parseBackcountryBbox(options.bbox);
  if (!bbox) return emptyBackcountryLoad();

  const result = emptyBackcountryLoad();
  if (options.zoom < 8) return result;

  const tuning: ArcgisQueryTuning = { zoom: options.zoom, bbox };
  const polygons = await queryArcgisGeoJson({
    serviceRoot: PA_DCNR_FORESTS_URL,
    layerId: 0,
    where: '1=1',
    outFields: 'OBJECTID,SF_Name,DistrictName,StParkName',
    tuning,
    bbox,
    resultRecordCount: 800,
  });

  for (const feature of boundaryFeatures(polygons)) pushFeature(result, feature);

  return result;
}

/** Pine Creek Gorge / Tioga sample. */
export const PA_DCNR_TEST_BBOX = '-77.55,41.35,-77.05,41.75';