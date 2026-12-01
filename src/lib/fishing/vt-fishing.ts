import {
  propByFieldName,
  queryArcgisGeoJson,
  textProp as arcgisTextProp,
  type ArcgisQueryTuning,
  nameFromFields,
} from '@/lib/backcountry/arcgis-geojson';
import { parseBackcountryBbox } from '@/lib/backcountry/parse-bbox';
import { bboxTouchesState } from '@/lib/backcountry/state-bbox';
import { VT_ANR_INFO_URL } from '@/lib/backcountry/sources';
import { vtAccessDetail, vtAccessSpecies, vtFacilityDetail, vtFamilyFishingDetail } from './fishing-detail';
import { emptyFishingGisLoad, pushFishingGisFeature } from './fishing-load-result';
import { FISHING_BATTENKILL_TEST_BBOX, type FishingGisKind, type FishingGisLoadResult, type FishingGisProperties } from './fishing-gis-types';

export { FISHING_BATTENKILL_TEST_BBOX };

const VT_TOURISM =
  'https://anrmaps.vermont.gov/arcgis/rest/services/Open_Data/OPENDATA_ANR_TOURISM_SP_NOCACHE_v2/MapServer';
const VT_FISH_ATLAS =
  'https://anrmaps.vermont.gov/arcgis/rest/services/map_services/MAP_ANR_ANRATLASFISHWILDLIFE_WM_NOCACHE/MapServer';

export type VtFishingLoadOptions = { bbox: string; zoom: number };

type LayerSpec = {
  serviceRoot: string;
  layerId: number;
  kind: FishingGisKind;
  where: string;
  outFields: string;
  nameFields: string[];
  fallback: string;
  minZoom: number;
  cap?: number;
  noPaging?: boolean;
};

const LAYERS: LayerSpec[] = [
  {
    serviceRoot: VT_TOURISM,
    layerId: 163,
    kind: 'fishing_access',
    where: '1=1',
    outFields:
      'OID,AccessName,WaterBody,Town,County,AccessType,RampType,Dock,BrookTrout,BrownTrout,RainbowTrout,LakeTrout,LandlockedSalmon,SmallmouthBass,LargemouthBass,NorthernPike,Walleye,YellowPerch,Muskellunge,ChainPickerel,BlackCrappie,WhiteCrappie,Panfish,Bullhead,Burbot,LakeWhitefish,RainbowSmelt,AmericanShad,WhitePerch,ChannelCatfish,Carp,Bowfin,LongnoseGar,Sheepshead',
    nameFields: ['AccessName', 'WaterBody', 'Town'],
    fallback: 'Fishing access',
    minZoom: 8,
  },
  {
    serviceRoot: VT_FISH_ATLAS,
    layerId: 31,
    noPaging: true,
    kind: 'special_regulation',
    where: '1=1',
    outFields:
      'Regs.vw_StreamGeneralRegs.WaterbodyName,Regs.vw_StreamGeneralRegs.SectionDescription,Regs.vw_StreamGeneralRegs.AlternateName,GDB_ANR_GEN.ANR_ADMIN.Econ_FISHREGS_line.FeatureDetailURL',
    nameFields: ['WaterbodyName', 'SectionDescription', 'AlternateName'],
    fallback: 'Special regulation stream',
    minZoom: 10,
  },
  {
    serviceRoot: VT_FISH_ATLAS,
    layerId: 32,
    noPaging: true,
    kind: 'special_regulation_lake',
    where: '1=1',
    outFields:
      'Regs.vw_LakePondGeneralRegs.WaterbodyName,Regs.vw_LakePondGeneralRegs.AlternateName,GDB_ANR_GEN.ANR_ADMIN.Econ_FISHREGS_poly.FeatureDetailURL',
    nameFields: ['WaterbodyName', 'AlternateName'],
    fallback: 'Special regulation water',
    minZoom: 9,
  },
  {
    serviceRoot: VT_FISH_ATLAS,
    layerId: 46,
    noPaging: true,
    kind: 'restricted_stream',
    where: '1=1',
    outFields: 'OBJECTID,WaterbodyName,SectionDescription',
    nameFields: ['WaterbodyName', 'SectionDescription'],
    fallback: 'Restricted stream',
    minZoom: 10,
  },
  {
    serviceRoot: VT_FISH_ATLAS,
    layerId: 47,
    noPaging: true,
    kind: 'restricted_lake',
    where: '1=1',
    outFields: 'OBJECTID,Name',
    nameFields: ['Name'],
    fallback: 'Restricted lake',
    minZoom: 9,
  },
  {
    serviceRoot: VT_FISH_ATLAS,
    layerId: 49,
    noPaging: true,
    kind: 'wild_trout',
    where: "trout_stat IN ('Wild Brook Trout Only','Mixed Wild Trout Only')",
    outFields: 'OBJECTID,trout_stat,brk_trout',
    nameFields: ['trout_stat', 'brk_trout'],
    fallback: 'Wild trout water',
    minZoom: 9,
    cap: 800,
  },
  {
    serviceRoot: VT_FISH_ATLAS,
    layerId: 21,
    noPaging: true,
    kind: 'streambank_fishing',
    where: "NAME LIKE '%Streambank%' OR NAME LIKE '%Shore Fishing%' OR NAME LIKE '%Riparian%'",
    outFields: 'OBJECTID,NAME,NOTES,PANOTES',
    nameFields: ['NAME', 'NOTES', 'PANOTES'],
    fallback: 'Streambank fishing',
    minZoom: 9,
    cap: 500,
  },
  {
    serviceRoot: VT_FISH_ATLAS,
    layerId: 53,
    noPaging: true,
    kind: 'family_fishing',
    where: '1=1',
    outFields: 'ID,FacilityName,StreetAddress,Town,ZipCode',
    nameFields: ['FacilityName'],
    fallback: 'Family-friendly fishing site',
    minZoom: 8,
  },
  {
    serviceRoot: VT_FISH_ATLAS,
    layerId: 51,
    noPaging: true,
    kind: 'fishing_facility',
    where: '1=1',
    outFields: 'OBJECTID,Facility,Address,Town,Zip',
    nameFields: ['Facility'],
    fallback: 'Fish & wildlife facility',
    minZoom: 8,
  },
];

/** Both layers are the state's own lists and carry no publication date. */
const VT_UNDATED_NOTE = 'VT Fish & Wildlife, ANR Atlas (no date published)';

function toFeatures(
  raw: Awaited<ReturnType<typeof queryArcgisGeoJson>>,
  spec: LayerSpec,
): GeoJSON.Feature<GeoJSON.Geometry, FishingGisProperties>[] {
  return raw.flatMap((feature) => {
    if (!feature.geometry) return [];
    const props = feature.properties ?? {};
    const objectId = String(
      propByFieldName(props, 'OBJECTID') ?? propByFieldName(props, 'OID') ?? propByFieldName(props, 'GlobalID') ?? propByFieldName(props, 'ID') ?? '',
    );
    const water = arcgisTextProp(propByFieldName(props, 'WaterBody') ?? propByFieldName(props, 'WaterbodyName')) ?? undefined;
    const troutStat = arcgisTextProp(propByFieldName(props, 'trout_stat')) ?? undefined;
    const flatProps =
      spec.kind === 'fishing_access'
        ? Object.fromEntries(Object.keys(props).map((k) => [k.split('.').pop() ?? k, props[k]]))
        : props;
    const county =
      arcgisTextProp(propByFieldName(props, 'County')) ?? undefined;
    const town =
      arcgisTextProp(propByFieldName(props, 'Town')) ?? undefined;
    const species =
      spec.kind === 'fishing_access' ? vtAccessSpecies(flatProps) ?? undefined : undefined;
    const accessDetail = spec.kind === 'fishing_access'
      ? vtAccessDetail(flatProps) || undefined
      : spec.kind === 'family_fishing'
        ? vtFamilyFishingDetail(props) || undefined
        : spec.kind === 'fishing_facility'
          ? vtFacilityDetail(props) || undefined
          : undefined;
    const undated = spec.kind === 'family_fishing' || spec.kind === 'fishing_facility';
    const regSection =
      arcgisTextProp(propByFieldName(props, 'SectionDescription')) ?? undefined;
    const href = arcgisTextProp(propByFieldName(props, 'FeatureDetailURL')) ?? VT_ANR_INFO_URL;
    return [{
      type: 'Feature' as const,
      id: `vtf-${spec.kind}-${objectId || spec.kind}`,
      geometry: feature.geometry,
      properties: {
        kind: spec.kind,
        name: nameFromFields(props, spec.nameFields, spec.fallback),
        source: 'vt' as const,
        state: 'VT' as const,
        href,
        objectId,
        ...(water ? { water } : {}),
        ...(county ? { county } : {}),
        ...(town ? { town } : {}),
        ...(species ? { species } : {}),
        ...(spec.kind === 'fishing_access' && flatProps
          ? {
            accessLabel: arcgisTextProp(flatProps.AccessType) ?? undefined,
            rampType: arcgisTextProp(flatProps.RampType) ?? undefined,
          }
          : {}),
        ...(regSection ? { regulation: regSection } : {}),
        ...(troutStat ? { detail: troutStat } : {}),
        ...(accessDetail ? { detail: accessDetail } : {}),
        ...(undated ? { sourceNote: VT_UNDATED_NOTE } : {}),
      },
    }];
  });
}

export async function loadVtFishing(options: VtFishingLoadOptions): Promise<FishingGisLoadResult> {
  const bbox = parseBackcountryBbox(options.bbox);
  if (!bbox || !bboxTouchesState(bbox, 'VT')) return emptyFishingGisLoad();

  const result = emptyFishingGisLoad();
  const tuning: ArcgisQueryTuning = { zoom: options.zoom, bbox };

  await Promise.all(
    LAYERS.map(async (spec) => {
      if (options.zoom < spec.minZoom) return;
      const raw = await queryArcgisGeoJson({
        serviceRoot: spec.serviceRoot,
        layerId: spec.layerId,
        where: spec.where,
        outFields: spec.outFields,
        tuning,
        bbox,
        resultRecordCount: spec.cap ?? 2000,
        omitResultRecordCount: spec.noPaging,
      });
      for (const feature of toFeatures(raw, spec)) pushFishingGisFeature(result, feature);
    }),
  );

  return result;
}

export function vtFishingActiveForBbox(bbox: string): boolean {
  const parsed = parseBackcountryBbox(bbox);
  return Boolean(parsed && bboxTouchesState(parsed, 'VT'));
}