import { AT_CENTERLINE_URL, AT_FACILITIES_URL, AT_INFO_URL } from './sources';
import {
  type ArcgisQueryTuning,
  nameFromFields,
  queryArcgisGeoJson,
} from './arcgis-geojson';
import { parseBackcountryBbox } from './parse-bbox';
import { emptyBackcountryLoad, pushFeature, type BackcountryLoadResult } from './load-result';
import type { BackcountryFeatureProperties, BackcountryKind } from './types';
import type { BackcountryLoadOptions } from './ny-dec';

type FacilityLayer = {
  layerId: number;
  kind: BackcountryKind;
  nameFields: string[];
};

const FACILITY_LAYERS: FacilityLayer[] = [
  { layerId: 4, kind: 'shelter', nameFields: ['Name'] },
  { layerId: 1, kind: 'campsite', nameFields: ['Name'] },
  { layerId: 2, kind: 'parking', nameFields: ['Name'] },
  { layerId: 5, kind: 'vista', nameFields: ['Name'] },
];

function toFeatures(
  raw: Awaited<ReturnType<typeof queryArcgisGeoJson>>,
  kind: BackcountryKind | 'at_trail',
  nameFields: string[],
): GeoJSON.Feature<GeoJSON.Geometry, BackcountryFeatureProperties>[] {
  return raw.flatMap((feature) => {
    if (!feature.geometry) return [];
    const props = feature.properties ?? {};
    const objectId = String(props.OBJECTID ?? props.objectid ?? '');
    const defaultName = kind === 'at_trail' ? 'Appalachian Trail' : 'A.T. site';
    return [{
      type: 'Feature' as const,
      id: `at-${kind}-${objectId}`,
      geometry: feature.geometry,
      properties: {
        kind,
        name: nameFromFields(props, nameFields, defaultName),
        source: 'at',
        state: '',
        href: AT_INFO_URL,
        objectId,
      },
    }];
  });
}

export async function loadAtBackcountry(options: BackcountryLoadOptions): Promise<BackcountryLoadResult> {
  const bbox = parseBackcountryBbox(options.bbox);
  if (!bbox) return emptyBackcountryLoad();

  const result = emptyBackcountryLoad();
  const tuning: ArcgisQueryTuning = { zoom: options.zoom, bbox };

  if (options.zoom >= 10) {
    const centerline = await queryArcgisGeoJson({
      serviceRoot: AT_CENTERLINE_URL,
      layerId: 0,
      where: '1=1',
      outFields: 'OBJECTID,Name',
      tuning,
      bbox,
      resultRecordCount: 500,
    });
    for (const feature of toFeatures(centerline, 'at_trail', ['Name'])) {
      pushFeature(result, feature);
    }
  }

  if (options.zoom >= 8) {
    const facilities = await Promise.all(
      FACILITY_LAYERS.map((layer) =>
        queryArcgisGeoJson({
          serviceRoot: AT_FACILITIES_URL,
          layerId: layer.layerId,
          where: '1=1',
          outFields: 'OBJECTID,Name,Status',
          tuning,
          bbox,
        }),
      ),
    );
    facilities.forEach((raw, index) => {
      const spec = FACILITY_LAYERS[index]!;
      for (const feature of toFeatures(raw, spec.kind, spec.nameFields)) {
        pushFeature(result, feature);
      }
    });
  }

  return result;
}

/** Franconia Ridge / White Mountains sample window. */
export const FRANCONIA_TEST_BBOX = '-71.7,44.0,-71.55,44.25';

/** Vermont A.T. near Sherburne Pass. */
export const VT_AT_TEST_BBOX = '-72.92,43.58,-72.78,43.72';