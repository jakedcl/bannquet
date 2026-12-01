import { nameFromFields, queryArcgisGeoJson, type ArcgisQueryTuning } from '@/lib/backcountry/arcgis-geojson';
import { arcgisLayerIndex, layerNameDate, pickLayerByName } from '@/lib/backcountry/arcgis-layer-index';
import { parseBackcountryBbox } from '@/lib/backcountry/parse-bbox';
import { bboxTouchesState } from '@/lib/backcountry/state-bbox';
import {
  paAccessDetail,
  paAccessKind,
  paBestFishingDetail,
  paClassADetail,
  paHatcheryDetail,
  paHatcheryHref,
  paReproductionDetail,
  paSpecialRegulation,
  paStockedDetail,
  paWildernessDetail,
} from './fishing-detail';
import { emptyFishingGisLoad, pushFishingGisFeature } from './fishing-load-result';
import {
  FISHING_POCONOS_TEST_BBOX,
  FISHING_SPRING_CREEK_TEST_BBOX,
  type FishingGisKind,
  type FishingGisLoadResult,
  type FishingGisProperties,
} from './fishing-gis-types';
import { PA_PFBC_INFO_URL } from './fishing-source-meta';

export { FISHING_POCONOS_TEST_BBOX, FISHING_SPRING_CREEK_TEST_BBOX };

export type PaFishingLoadOptions = { bbox: string; zoom: number };

/** PASDA is the canonical host. maps.pasda.psu.edu answers "service not started"; do not use it. */
export const PASDA_PFBC_URL = 'https://mapservices.pasda.psu.edu/server/rest/services/pasda/PAFishBoat/MapServer';
const PFBC_ACCESS_URL =
  'https://services8.arcgis.com/qnunbWxvlJsj1oVm/arcgis/rest/services/Fishing_and_Boating_Access/FeatureServer';
const PASDA_MAX = 1000;

type Props = Record<string, unknown>;
type Feature = GeoJSON.Feature<GeoJSON.Geometry, FishingGisProperties>;

export type PasdaSpec = {
  /** Matched against the PASDA layer name; ids change when PFBC republishes. */
  name: RegExp;
  kind: FishingGisKind;
  minZoom: number;
  cap?: number;
  outFields: string;
  nameFields: string[];
  fallback: string;
  /** What the source line calls this list; the date comes from the layer name. */
  list: string;
  detail: (props: Props, layerDate: string | null) => string;
  regulation?: (props: Props) => string;
  /** Official per-feature link fields (pa.gov only). */
  linkFields?: string[];
  href?: (props: Props) => string;
};

export const PA_PASDA_LAYERS: PasdaSpec[] = [
  {
    name: /^Class A Streams \d{6}$/,
    kind: 'wild_trout_stream',
    minZoom: 10,
    outFields: 'OBJECTID,WtrName,Fishery,SecUpper_1,SecLower_1,COUNTY_NAM',
    nameFields: ['WtrName'],
    fallback: 'Class A stream',
    list: 'PFBC Class A wild trout streams',
    detail: (p) => paClassADetail(p),
  },
  {
    name: /^Wilderness Trout Streams \d{6}$/,
    kind: 'wild_trout_stream',
    minZoom: 10,
    outFields: 'OBJECTID,WtrName,SecUpper_1,SecLower_1,SecMgmtPro,CTNAME',
    nameFields: ['WtrName'],
    fallback: 'Wilderness trout stream',
    list: 'PFBC Wilderness Trout Streams',
    detail: (p) => paWildernessDetail(p),
  },
  {
    name: /^Trout Natural Reproduction \d{6}$/,
    kind: 'trout_reproduction',
    minZoom: 11,
    cap: 800,
    outFields: 'OBJECTID,WtrName,Limits,County',
    nameFields: ['WtrName'],
    fallback: 'Stream',
    list: 'PFBC trout natural reproduction',
    detail: (p) => paReproductionDetail(p),
  },
  {
    name: /^Trout Stocked Sections \d{4}$/,
    kind: 'stocked_stream',
    minZoom: 10,
    outFields: 'OBJECTID,WtrName,SecUpper_1,SecLower_1,County,Reg_Name,Reg_Link',
    nameFields: ['WtrName'],
    fallback: 'Stocked trout water',
    list: 'PFBC trout stocking list',
    detail: (p, date) => paStockedDetail(p, date),
    linkFields: ['Reg_Link'],
  },
  {
    name: /^Fishing Special Regulation Streams \d{6}$/,
    kind: 'special_regulation',
    minZoom: 10,
    outFields: 'OBJECTID,WtrName,SecUpper_1,SecLower_1,Spec_Reg_1,Spec_Reg_2,Reg_Link_1,CountyStri',
    nameFields: ['WtrName'],
    fallback: 'Special regulation stream',
    list: 'PFBC fishing special regulation streams',
    detail: (p) => join([text(p.SecUpper_1) && text(p.SecLower_1) ? `From ${text(p.SecUpper_1)} to ${text(p.SecLower_1)}` : '']),
    regulation: paSpecialRegulation,
    linkFields: ['Reg_Link_1'],
  },
  {
    name: /^Fishing Special Regulation Lakes \d{6}$/,
    kind: 'special_regulation_lake',
    minZoom: 9,
    outFields: 'OBJECTID,WtrName,GNIS_NAME,Spec_Reg_1,Spec_Reg_2,Spec_Reg_3,Reg_Link_1,COUNTY_1,AreaAcres',
    nameFields: ['WtrName', 'GNIS_NAME'],
    fallback: 'Special regulation lake',
    list: 'PFBC fishing special regulation lakes',
    detail: (p) => (typeof p.AreaAcres === 'number' && p.AreaAcres > 0 ? `${Math.round(p.AreaAcres).toLocaleString('en-US')} acres` : ''),
    regulation: paSpecialRegulation,
    linkFields: ['Reg_Link_1'],
  },
  {
    name: /^Best Fishing Waters Streams \d{6}$/,
    kind: 'best_fishing_stream',
    minZoom: 10,
    outFields: '*',
    nameFields: ['WtrName'],
    fallback: 'Best Fishing Water',
    list: 'PFBC Best Fishing Waters',
    detail: (p) => paBestFishingDetail(p),
  },
  {
    name: /^Best Fishing Waters Lakes \d{6}$/,
    kind: 'best_fishing_lake',
    minZoom: 8,
    outFields: '*',
    nameFields: ['WtrName'],
    fallback: 'Best Fishing Water',
    list: 'PFBC Best Fishing Waters',
    detail: (p) => paBestFishingDetail(p),
  },
  {
    name: /^Hatcheries \d{6}$/,
    kind: 'fishing_facility',
    minZoom: 8,
    outFields: 'OBJECTID,FULL_NAME,NAME,COUNTY,Link,VISITOR_CE,TROUT,WARM_COOL,STEEL_SALM',
    nameFields: ['FULL_NAME', 'NAME'],
    fallback: 'State fish hatchery',
    list: 'PFBC state fish hatcheries',
    detail: (p) => paHatcheryDetail(p),
    href: paHatcheryHref,
  },
];

function text(value: unknown): string {
  return typeof value === 'string' ? value.replace(/\s+/g, ' ').trim() : '';
}

function join(parts: string[]): string {
  return parts.filter(Boolean).join(' · ');
}

function officialLink(props: Props, fields: string[] | undefined): string {
  for (const field of fields ?? []) {
    const value = text(props[field]);
    if (/^https:\/\/www\.pa\.gov\//.test(value)) return value;
  }
  return PA_PFBC_INFO_URL;
}

async function loadPasda(
  bbox: [number, number, number, number],
  tuning: ArcgisQueryTuning,
  zoom: number,
): Promise<Feature[]> {
  const index = await arcgisLayerIndex(PASDA_PFBC_URL);
  const batches = await Promise.all(
    PA_PASDA_LAYERS.map(async (spec) => {
      if (zoom < spec.minZoom) return [];
      const layer = pickLayerByName(index, spec.name);
      // A layer PFBC renamed or dropped is left off, not guessed.
      if (!layer) return [];
      const date = layerNameDate(layer.name);
      const raw = await queryArcgisGeoJson({
        serviceRoot: PASDA_PFBC_URL,
        layerId: layer.id,
        where: '1=1',
        outFields: spec.outFields,
        tuning,
        bbox,
        resultRecordCount: Math.min(spec.cap ?? PASDA_MAX, PASDA_MAX),
        throwOnError: true,
      });
      const sourceNote = date ? `${spec.list}, layer dated ${date}` : `${spec.list} (no date published)`;
      return raw.flatMap((f): Feature[] => {
        if (!f.geometry) return [];
        const props = f.properties;
        const objectId = String(props.OBJECTID ?? '');
        const detail = spec.detail(props, date);
        const regulation = spec.regulation?.(props) ?? '';
        return [{
          type: 'Feature',
          id: `paf-${spec.kind}-${layer.id}-${objectId}`,
          geometry: f.geometry,
          properties: {
            kind: spec.kind,
            name: nameFromFields(props, spec.nameFields, spec.fallback),
            source: 'pa',
            state: 'PA',
            href: spec.href ? spec.href(props) : officialLink(props, spec.linkFields),
            objectId,
            ...(detail ? { detail } : {}),
            ...(regulation ? { regulation } : {}),
            sourceNote,
          },
        }];
      });
    }),
  );
  return batches.flat();
}

const ACCESS_NOTE = 'PFBC fishing and boating access, layer updated Nov 2022';

async function loadAccess(bbox: [number, number, number, number], tuning: ArcgisQueryTuning): Promise<Feature[]> {
  const raw = await queryArcgisGeoJson({
    serviceRoot: PFBC_ACCESS_URL,
    layerId: 20,
    where: '1=1',
    outFields:
      'FID,ACC_NAME,WATERBODY,MUNICPAL,COUNTY,OWNER,FEE,PIER,SHORE_FISH,RAMP,RAMP_PAVE,DOCK,HP_FullDes,Parking_Fu',
    tuning,
    bbox,
    resultRecordCount: 2000,
    throwOnError: true,
  });
  return raw.flatMap((f): Feature[] => {
    if (!f.geometry) return [];
    const props = f.properties;
    const kind = paAccessKind(props);
    const objectId = String(props.FID ?? '');
    const water = text(props.WATERBODY);
    const county = text(props.COUNTY);
    const detail = paAccessDetail(props);
    return [{
      type: 'Feature',
      id: `paf-${kind}-${objectId}`,
      geometry: f.geometry,
      properties: {
        kind,
        name: nameFromFields(props, ['ACC_NAME', 'WATERBODY'], 'Access site'),
        source: 'pa',
        state: 'PA',
        // The layer's own "more info" link is a Google search, so it is not used.
        href: PA_PFBC_INFO_URL,
        objectId,
        ...(water ? { water: county ? `${water}, ${county} County` : water } : {}),
        ...(detail ? { detail } : {}),
        sourceNote: ACCESS_NOTE,
      },
    }];
  });
}

/**
 * Pennsylvania (PFBC). Any layer failing throws, so the route returns an uncached degraded
 * result instead of caching an empty map for 24 hours.
 */
export async function loadPaFishing(options: PaFishingLoadOptions): Promise<FishingGisLoadResult> {
  const bbox = parseBackcountryBbox(options.bbox);
  if (!bbox || !bboxTouchesState(bbox, 'PA')) return emptyFishingGisLoad();

  const tuning: ArcgisQueryTuning = { zoom: options.zoom, bbox };
  const [pasda, access] = await Promise.all([
    options.zoom >= 8 ? loadPasda(bbox, tuning, options.zoom) : Promise.resolve([]),
    options.zoom >= 8 ? loadAccess(bbox, tuning) : Promise.resolve([]),
  ]);

  const result = emptyFishingGisLoad();
  for (const feature of [...pasda, ...access]) pushFishingGisFeature(result, feature);
  return result;
}

export function paFishingActiveForBbox(bbox: string): boolean {
  const parsed = parseBackcountryBbox(bbox);
  return Boolean(parsed && bboxTouchesState(parsed, 'PA'));
}
