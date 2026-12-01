import { queryArcgisGeoJson, type ArcgisQueryTuning, nameFromFields } from '@/lib/backcountry/arcgis-geojson';
import { parseBackcountryBbox } from '@/lib/backcountry/parse-bbox';
import { bboxTouchesState } from '@/lib/backcountry/state-bbox';
import { nyTroutDetail, nyTroutRegulation } from './fishing-detail';
import { emptyFishingGisLoad, pushFishingGisFeature } from './fishing-load-result';
import type { FishingGisKind, FishingGisLoadResult, FishingGisProperties } from './fishing-gis-types';
import {
  FISHING_AUSABLE_TEST_BBOX,
  FISHING_CATSKILLS_TEST_BBOX,
  NY_DEC_FISHING_INFO_URL,
  NY_DEC_WATER_ACTIVITIES_URL,
} from './ny-dec-types';

export { FISHING_AUSABLE_TEST_BBOX, FISHING_CATSKILLS_TEST_BBOX };

export type NyDecFishingLoadOptions = {
  bbox: string;
  zoom: number;
};

type LayerSpec = {
  layerId: number;
  kind: FishingGisKind;
  where: string;
  outFields: string;
  nameFields: string[];
  fallback: string;
  minZoom: number;
};

const LINE_OUT =
  'OBJECTID,WATER,DESCRIPTION,MGMTCAT,COMMENTS,RESTRICTIONS,SPEREGAREA,HARVESTREG,CRREG,SCHEDULE,TOTALTROUT,STOCKEDSPECIES';

const LAYERS: LayerSpec[] = [
  {
    layerId: 0,
    kind: 'trout_stream',
    where: '1=1',
    outFields: LINE_OUT,
    nameFields: ['WATER', 'DESCRIPTION', 'MGMTCAT'],
    fallback: 'Trout stream',
    minZoom: 10,
  },
  {
    layerId: 1,
    kind: 'special_regulation',
    where: '1=1',
    outFields: LINE_OUT,
    nameFields: ['WATER', 'SPEREGAREA', 'DESCRIPTION'],
    fallback: 'Special regulations',
    minZoom: 10,
  },
  {
    layerId: 2,
    kind: 'pfr_access',
    where: '1=1',
    outFields: 'OBJECTID,WATER,AGENCY,COMMENTS',
    nameFields: ['WATER', 'AGENCY', 'COMMENTS'],
    fallback: 'Public fishing rights',
    minZoom: 9,
  },
  {
    layerId: 3,
    kind: 'dec_parking',
    where: '1=1',
    outFields: 'OBJECTID,WATER,AGENCY,COMMENTS,FIN',
    nameFields: ['WATER', 'COMMENTS', 'FIN'],
    fallback: 'Parking area',
    minZoom: 8,
  },
  {
    layerId: 4,
    kind: 'fishing_pier',
    where: '1=1',
    outFields: 'OBJECTID,NAME,FACILITY,DESCRIP,PHOTO_LINK',
    nameFields: ['NAME', 'FACILITY', 'DESCRIP'],
    fallback: 'Fishing pier',
    minZoom: 8,
  },
  {
    layerId: 5,
    kind: 'boat_launch',
    where: '1=1',
    outFields: 'OBJECTID,WATERBODY,TOWN,COUNTY,COMMENTS,WEBLINK,ACCESS_TYP',
    nameFields: ['WATERBODY', 'TOWN', 'COMMENTS'],
    fallback: 'Boat launch',
    minZoom: 8,
  },
];

function toFeature(
  raw: Awaited<ReturnType<typeof queryArcgisGeoJson>>,
  spec: LayerSpec,
): GeoJSON.Feature<GeoJSON.Geometry, FishingGisProperties>[] {
  return raw.flatMap((feature) => {
    if (!feature.geometry) return [];
    const props = feature.properties ?? {};
    const objectId = String(props.OBJECTID ?? props.objectid ?? '');
    const water = String(props.WATER ?? props.WATERBODY ?? '').trim() || undefined;
    const isTrout = spec.kind === 'trout_stream' || spec.kind === 'special_regulation';
    const detail = isTrout ? nyTroutDetail(props) : '';
    const regulation = isTrout ? nyTroutRegulation(props) : '';
    const weblink = typeof props.WEBLINK === 'string' && /^https?:\/\//i.test(props.WEBLINK.trim()) ? props.WEBLINK.trim() : '';
    return [{
      type: 'Feature' as const,
      id: `nyf-${spec.kind}-${objectId}`,
      geometry: feature.geometry,
      properties: {
        kind: spec.kind,
        name: nameFromFields(props, spec.nameFields, spec.fallback),
        source: 'ny-dec' as const,
        state: 'NY' as const,
        href: weblink || NY_DEC_FISHING_INFO_URL,
        objectId,
        ...(water ? { water } : {}),
        ...(detail ? { detail } : {}),
        ...(regulation ? { regulation } : {}),
      },
    }];
  });
}

export async function loadNyDecFishing(options: NyDecFishingLoadOptions): Promise<FishingGisLoadResult> {
  const bbox = parseBackcountryBbox(options.bbox);
  if (!bbox || !bboxTouchesState(bbox, 'NY')) return emptyFishingGisLoad();

  const result = emptyFishingGisLoad();
  const tuning: ArcgisQueryTuning = { zoom: options.zoom, bbox };

  await Promise.all(
    LAYERS.map(async (spec) => {
      if (options.zoom < spec.minZoom) return;
      const raw = await queryArcgisGeoJson({
        serviceRoot: NY_DEC_WATER_ACTIVITIES_URL,
        layerId: spec.layerId,
        where: spec.where,
        outFields: spec.outFields,
        tuning,
        bbox,
        resultRecordCount: spec.kind === 'pfr_access' ? 800 : 2000,
      });
      for (const feature of toFeature(raw, spec)) pushFishingGisFeature(result, feature);
    }),
  );

  return result;
}

export function nyDecFishingActiveForBbox(bbox: string): boolean {
  const parsed = parseBackcountryBbox(bbox);
  return Boolean(parsed && bboxTouchesState(parsed, 'NY'));
}