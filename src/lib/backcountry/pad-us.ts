import { PAD_US_INFO_URL, PAD_US_URL } from './sources';
import { type ArcgisQueryTuning, queryArcgisGeoJson } from './arcgis-geojson';
import { parseBackcountryBbox } from './parse-bbox';
import { emptyBackcountryLoad, pushFeature, type BackcountryLoadResult } from './load-result';
import type { BackcountryFeatureProperties } from './types';
import type { BackcountryLoadOptions } from './ny-dec';

const PAD_WHERE = "Pub_Access='OA'";

function polygonFeatures(
  raw: Awaited<ReturnType<typeof queryArcgisGeoJson>>,
): GeoJSON.Feature<GeoJSON.Geometry, BackcountryFeatureProperties>[] {
  return raw.flatMap((feature) => {
    if (!feature.geometry) return [];
    const props = feature.properties ?? {};
    const objectId = String(props.OBJECTID ?? props.objectid ?? '');
    return [{
      type: 'Feature' as const,
      id: `pad-us-${objectId}`,
      geometry: feature.geometry,
      properties: {
        kind: 'public_land',
        name: 'Open public land',
        source: 'pad-us',
        state: '',
        href: PAD_US_INFO_URL,
        objectId,
      },
    }];
  });
}

export async function loadPadUsBackcountry(options: BackcountryLoadOptions): Promise<BackcountryLoadResult> {
  const bbox = parseBackcountryBbox(options.bbox);
  if (!bbox) return emptyBackcountryLoad();

  const result = emptyBackcountryLoad();
  const tuning: ArcgisQueryTuning = { zoom: options.zoom, bbox };

  if (options.zoom < 7) return result;

  const polygons = await queryArcgisGeoJson({
    serviceRoot: PAD_US_URL,
    layerId: 0,
    where: PAD_WHERE,
    outFields: 'OBJECTID,Pub_Access',
    tuning,
    bbox,
    resultRecordCount: 1500,
  });

  for (const feature of polygonFeatures(polygons)) pushFeature(result, feature);

  return result;
}