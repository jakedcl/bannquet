import { queryArcgisGeoJson, type ArcgisQueryTuning, nameFromFields } from '@/lib/backcountry/arcgis-geojson';
import { parseBackcountryBbox } from '@/lib/backcountry/parse-bbox';
import { bboxTouchesState } from '@/lib/backcountry/state-bbox';
import { NH_GRANIT_INFO_URL, NH_GRANIT_URL } from '@/lib/backcountry/sources';
import { distanceMeters } from '@/lib/backcountry/backcountry-merge';
import { emptyFishingGisLoad, pushFishingGisFeature } from './fishing-load-result';
import {
  FISHING_WHITE_MOUNTAINS_TEST_BBOX,
  type FishingGisKind,
  type FishingGisLoadResult,
  type FishingGisProperties,
} from './fishing-gis-types';

export { FISHING_WHITE_MOUNTAINS_TEST_BBOX };

const NH_FG_ROOT = 'https://services8.arcgis.com/hg1B9Egwk1I5p300/arcgis/rest/services';
const NH_FG_INFO = 'https://www.wildlife.nh.gov/fishing';
const NH_FG_ACCESS = `${NH_FG_ROOT}/nh_access_sites/FeatureServer`;
const NH_FG_STOCKING = `${NH_FG_ROOT}/FishStocking_view/FeatureServer`;

const GRANIT_ACCESS_WHERE = "prim_use IN ('Boat','Cartop') OR dock IN ('Y','y')";

export type NhFishingLoadOptions = { bbox: string; zoom: number };

type LayerSpec = {
  serviceRoot: string;
  layerId: number;
  kind: FishingGisKind;
  where: string;
  outFields: string;
  nameFields: string[];
  fallback: string;
  minZoom: number;
  href: string;
  source: FishingGisProperties['source'];
  cap?: number;
};

const FG_LAYERS: LayerSpec[] = [
  {
    serviceRoot: NH_FG_STOCKING,
    layerId: 2,
    kind: 'stocked_stream',
    where: '1=1',
    outFields: 'OBJECTID,GNIS_Name,BOW_TOWN,STOCKED,BT_SUM',
    nameFields: ['GNIS_Name', 'BOW_TOWN', 'STOCKED'],
    fallback: 'Stocked stream',
    minZoom: 10,
    href: NH_FG_INFO,
    source: 'nh',
  },
  {
    serviceRoot: NH_FG_STOCKING,
    layerId: 3,
    kind: 'stocked_lake',
    where: '1=1',
    outFields: 'OBJECTID,GNIS_Name,BOW_TOWN,NHFISHNOTE,STOCKED',
    nameFields: ['GNIS_Name', 'BOW_TOWN', 'NHFISHNOTE'],
    fallback: 'Stocked lake',
    minZoom: 9,
    href: NH_FG_INFO,
    source: 'nh',
  },
  {
    serviceRoot: NH_FG_STOCKING,
    layerId: 1,
    kind: 'kids_pond',
    where: '1=1',
    outFields: 'OBJECTID,BOW,Town,Comment',
    nameFields: ['BOW', 'Town', 'Comment'],
    fallback: 'Kids fishing pond',
    minZoom: 8,
    href: NH_FG_INFO,
    source: 'nh',
  },
];

function pointCoord(geometry: GeoJSON.Geometry): [number, number] | null {
  if (geometry.type === 'Point') {
    const c = geometry.coordinates;
    if (typeof c[0] === 'number' && typeof c[1] === 'number') return [c[0], c[1]];
  }
  return null;
}

function dedupeNhAccess(
  fg: GeoJSON.Feature<GeoJSON.Geometry, FishingGisProperties>[],
  granit: GeoJSON.Feature<GeoJSON.Geometry, FishingGisProperties>[],
): GeoJSON.Feature<GeoJSON.Geometry, FishingGisProperties>[] {
  const keptFg = [...fg];
  const granitKept: typeof granit = [];
  for (const g of granit) {
    const loc = g.geometry ? pointCoord(g.geometry) : null;
    if (!loc) continue;
    const dup = keptFg.some(
      (f) => f.geometry && pointCoord(f.geometry) && distanceMeters(loc, pointCoord(f.geometry)!) < 45,
    );
    if (!dup) granitKept.push(g);
  }
  return [...keptFg, ...granitKept];
}

function toFeatures(
  raw: Awaited<ReturnType<typeof queryArcgisGeoJson>>,
  spec: Pick<LayerSpec, 'kind' | 'nameFields' | 'fallback' | 'href' | 'source'>,
  idPrefix: string,
): GeoJSON.Feature<GeoJSON.Geometry, FishingGisProperties>[] {
  return raw.flatMap((feature) => {
    if (!feature.geometry) return [];
    const props = feature.properties ?? {};
    const objectId = String(props.OBJECTID ?? props.objectid ?? props.objectid_1 ?? '');
    const water = String(
      props.water_body ?? props.WATER_BODY ?? props.GNIS_Name ?? props.BOW ?? '',
    ).trim() || undefined;
    return [{
      type: 'Feature' as const,
      id: `${idPrefix}-${spec.kind}-${objectId}`,
      geometry: feature.geometry,
      properties: {
        kind: spec.kind,
        name: nameFromFields(props, spec.nameFields, spec.fallback),
        source: spec.source,
        state: 'NH' as const,
        href: spec.href,
        objectId,
        ...(water ? { water } : {}),
      },
    }];
  });
}

export async function loadNhFishing(options: NhFishingLoadOptions): Promise<FishingGisLoadResult> {
  const bbox = parseBackcountryBbox(options.bbox);
  if (!bbox || !bboxTouchesState(bbox, 'NH')) return emptyFishingGisLoad();

  const result = emptyFishingGisLoad();
  const tuning: ArcgisQueryTuning = { zoom: options.zoom, bbox };

  const accessFgSpec: LayerSpec = {
    serviceRoot: NH_FG_ACCESS,
    layerId: 0,
    kind: 'fishing_access',
    where: '1=1',
    outFields: 'OBJECTID,FACILITY,WATER_BODY,TOWN,COUNTY,ACCESS_TYP,RAMP,DOCK',
    nameFields: ['FACILITY', 'WATER_BODY', 'TOWN'],
    fallback: 'Access site',
    minZoom: 8,
    href: NH_FG_INFO,
    source: 'nh',
  };

  const [fgAccessRaw, granitRaw, ...stocked] = await Promise.all([
    options.zoom >= accessFgSpec.minZoom
      ? queryArcgisGeoJson({
          serviceRoot: accessFgSpec.serviceRoot,
          layerId: accessFgSpec.layerId,
          where: accessFgSpec.where,
          outFields: accessFgSpec.outFields,
          tuning,
          bbox,
          resultRecordCount: 2000,
        })
      : Promise.resolve([]),
    options.zoom >= 8
      ? queryArcgisGeoJson({
          serviceRoot: NH_GRANIT_URL,
          layerId: 0,
          where: GRANIT_ACCESS_WHERE,
          outFields: 'objectid,facility,water_body,town,county,prim_use,dock,ramp',
          tuning,
          bbox,
          resultRecordCount: 2000,
        })
      : Promise.resolve([]),
    ...FG_LAYERS.map(async (spec) => {
      if (options.zoom < spec.minZoom) return [] as Awaited<ReturnType<typeof queryArcgisGeoJson>>;
      return queryArcgisGeoJson({
        serviceRoot: spec.serviceRoot,
        layerId: spec.layerId,
        where: spec.where,
        outFields: spec.outFields,
        tuning,
        bbox,
        resultRecordCount: spec.cap ?? 2000,
      });
    }),
  ]);

  const fgAccess = toFeatures(fgAccessRaw, accessFgSpec, 'nhf');
  const granitAccess = toFeatures(granitRaw, {
    kind: 'fishing_access',
    nameFields: ['facility', 'water_body', 'town'],
    fallback: 'Access site',
    href: NH_GRANIT_INFO_URL,
    source: 'nh',
  }, 'nhg');

  for (const feature of dedupeNhAccess(fgAccess, granitAccess)) {
    pushFishingGisFeature(result, feature);
  }

  FG_LAYERS.forEach((spec, index) => {
    for (const feature of toFeatures(stocked[index] ?? [], spec, 'nhf')) {
      pushFishingGisFeature(result, feature);
    }
  });

  return result;
}

export function nhFishingActiveForBbox(bbox: string): boolean {
  const parsed = parseBackcountryBbox(bbox);
  return Boolean(parsed && bboxTouchesState(parsed, 'NH'));
}