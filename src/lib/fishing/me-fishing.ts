import { nameFromFields, queryArcgisGeoJson, textProp, type ArcgisQueryTuning } from '@/lib/backcountry/arcgis-geojson';
import { parseBackcountryBbox } from '@/lib/backcountry/parse-bbox';
import { bboxTouchesState } from '@/lib/backcountry/state-bbox';
import { meCoastalDetail, meHeritageDetail, meLaunchDetail, mePfasAdvisoryDetail } from './fishing-detail';
import { emptyFishingGisLoad, pushFishingGisFeature } from './fishing-load-result';
import {
  FISHING_MAINE_COAST_TEST_BBOX,
  FISHING_RANGELEY_TEST_BBOX,
  type FishingGisLoadResult,
  type FishingGisProperties,
} from './fishing-gis-types';
import { ME_CONSUMPTION_ADVISORY_URL, ME_IFW_FISHING_URL } from './fishing-source-meta';

export { FISHING_MAINE_COAST_TEST_BBOX, FISHING_RANGELEY_TEST_BBOX };

export type MeFishingLoadOptions = { bbox: string; zoom: number };

const LAUNCH_URL =
  'https://services1.arcgis.com/RbMX0mRVOFNTdLzd/ArcGIS/rest/services/Maine_GeoLibrary_Structure/FeatureServer';
const HABITAT_URL =
  'https://services1.arcgis.com/RbMX0mRVOFNTdLzd/arcgis/rest/services/Maine_Stream_Habitat_Viewer/FeatureServer';
const COASTAL_URL =
  'https://services1.arcgis.com/RbMX0mRVOFNTdLzd/arcgis/rest/services/Maine_Coastal_Public_Access_Sites_April_2026/FeatureServer';
const PFAS_URL =
  'https://services1.arcgis.com/RbMX0mRVOFNTdLzd/arcgis/rest/services/PFAS_Do_Not_Eat_Advisory_Area/FeatureServer';

const LAUNCH_NOTE = 'Maine GeoLibrary public boat launches';
const HERITAGE_NOTE = 'MDIFW Heritage Fish Waters (Maine Stream Habitat Viewer, layer 13)';
const COASTAL_NOTE = 'Maine coastal public access sites approved for online sharing (Apr 2026)';
const PFAS_NOTE = 'Maine DEP PFAS Do Not Eat Advisory Area (GIS data last updated Nov 2025)';

type Feature = GeoJSON.Feature<GeoJSON.Geometry, FishingGisProperties>;

function text(value: unknown): string {
  return textProp(value) ?? '';
}

function meProps(
  kind: FishingGisProperties['kind'],
  objectId: string,
  rest: Omit<FishingGisProperties, 'kind' | 'source' | 'state' | 'objectId'>,
): FishingGisProperties {
  return { kind, source: 'me', state: 'ME', objectId, ...rest };
}

function coastalHref(raw: unknown): string {
  const line = text(raw);
  const match = line.match(/https?:\/\/[^\s|]+/i);
  if (match) return match[0].replace(/^http:\/\//i, 'https://');
  return ME_IFW_FISHING_URL;
}

async function loadLaunches(bbox: [number, number, number, number], tuning: ArcgisQueryTuning): Promise<Feature[]> {
  const raw = await queryArcgisGeoJson({
    serviceRoot: LAUNCH_URL,
    layerId: 1,
    where: '1=1',
    outFields: 'OBJECTID,FILE_NO,WATER_BODY,MCD,TYPERAMP,TIDE_COMBO,OWNSHIP,ADA',
    tuning,
    bbox,
    resultRecordCount: 2000,
    throwOnError: true,
  });
  return raw.flatMap((f): Feature[] => {
    if (!f.geometry) return [];
    const p = f.properties;
    const objectId = String(p.FILE_NO ?? p.OBJECTID ?? '');
    const water = text(p.WATER_BODY);
    return [{
      type: 'Feature',
      id: `mef-boat_launch-${objectId}`,
      geometry: f.geometry,
      properties: meProps('boat_launch', objectId, {
        name: water ? `${water} boat launch` : 'Boat launch',
        href: ME_IFW_FISHING_URL,
        ...(water ? { water } : {}),
        detail: meLaunchDetail(p),
        sourceNote: LAUNCH_NOTE,
        sourceWaterType: text(p.TIDE_COMBO) || undefined,
      }),
    }];
  });
}

async function loadHeritage(bbox: [number, number, number, number], tuning: ArcgisQueryTuning): Promise<Feature[]> {
  const raw = await queryArcgisGeoJson({
    serviceRoot: HABITAT_URL,
    layerId: 13,
    where: '1=1',
    outFields: 'OBJECTID,Pond_Name,Heritage_Fish,Last_Year_Stocked',
    tuning,
    bbox,
    resultRecordCount: 800,
    throwOnError: true,
  });
  return raw.flatMap((f): Feature[] => {
    if (!f.geometry) return [];
    const p = f.properties;
    const objectId = String(p.OBJECTID ?? '');
    return [{
      type: 'Feature',
      id: `mef-wild_trout-${objectId}`,
      geometry: f.geometry,
      properties: meProps('wild_trout', objectId, {
        name: nameFromFields(p, ['Pond_Name'], 'Heritage Fish Water'),
        href: ME_IFW_FISHING_URL,
        detail: meHeritageDetail(p),
        sourceNote: HERITAGE_NOTE,
      }),
    }];
  });
}

async function loadCoastal(bbox: [number, number, number, number], tuning: ArcgisQueryTuning): Promise<Feature[]> {
  const raw = await queryArcgisGeoJson({
    serviceRoot: COASTAL_URL,
    layerId: 74,
    where: '1=1',
    outFields: 'OBJECTID,NAME,TOWN,fishing_rec,hyperlinks',
    tuning,
    bbox,
    resultRecordCount: 2000,
    throwOnError: true,
  });
  return raw.flatMap((f): Feature[] => {
    if (!f.geometry) return [];
    const p = f.properties;
    const objectId = String(p.OBJECTID ?? '');
    const town = text(p.TOWN);
    return [{
      type: 'Feature',
      id: `mef-coastal_access-${objectId}`,
      geometry: f.geometry,
      properties: meProps('coastal_access', objectId, {
        name: nameFromFields(p, ['NAME'], 'Coastal access'),
        href: coastalHref(p.hyperlinks),
        ...(town ? { water: `${town}, ME` } : {}),
        detail: meCoastalDetail(p),
        sourceNote: COASTAL_NOTE,
      }),
    }];
  });
}

async function loadPfasAdvisories(bbox: [number, number, number, number], tuning: ArcgisQueryTuning): Promise<Feature[]> {
  const raw = await queryArcgisGeoJson({
    serviceRoot: PFAS_URL,
    layerId: 1,
    where: '1=1',
    outFields: 'OBJECTID,AreaName,AreaDescription,AreaSqMi',
    tuning,
    bbox,
    resultRecordCount: 20,
    throwOnError: true,
  });
  return raw.flatMap((f): Feature[] => {
    if (!f.geometry) return [];
    const p = f.properties;
    const objectId = String(p.OBJECTID ?? '');
    const sqMi = typeof p.AreaSqMi === 'number' ? p.AreaSqMi : null;
    return [{
      type: 'Feature',
      id: `mef-fish_consumption_advisory-${objectId}`,
      geometry: f.geometry,
      properties: meProps('fish_consumption_advisory', objectId, {
        name: nameFromFields(p, ['AreaName'], 'PFAS advisory area'),
        href: ME_CONSUMPTION_ADVISORY_URL,
        detail: mePfasAdvisoryDetail(p),
        ...(sqMi ? { water: `About ${sqMi.toFixed(1)} sq mi` } : {}),
        sourceNote: PFAS_NOTE,
      }),
    }];
  });
}

/** Maine (GeoLibrary / MDIFW). No token-gated IFW host and no private lake-access sampling points. */
export async function loadMeFishing(options: MeFishingLoadOptions): Promise<FishingGisLoadResult> {
  const bbox = parseBackcountryBbox(options.bbox);
  if (!bbox || !bboxTouchesState(bbox, 'ME')) return emptyFishingGisLoad();

  const tuning: ArcgisQueryTuning = { zoom: options.zoom, bbox };
  const zoom = options.zoom;

  const [launches, heritage, coastal, pfas] = await Promise.all([
    zoom >= 8 ? loadLaunches(bbox, tuning) : Promise.resolve([]),
    zoom >= 9 ? loadHeritage(bbox, tuning) : Promise.resolve([]),
    zoom >= 8 ? loadCoastal(bbox, tuning) : Promise.resolve([]),
    zoom >= 9 ? loadPfasAdvisories(bbox, tuning) : Promise.resolve([]),
  ]);

  const result = emptyFishingGisLoad();
  for (const feature of [...launches, ...heritage, ...coastal, ...pfas]) {
    pushFishingGisFeature(result, feature);
  }
  return result;
}

export function meFishingActiveForBbox(bbox: string): boolean {
  const parsed = parseBackcountryBbox(bbox);
  return Boolean(parsed && bboxTouchesState(parsed, 'ME'));
}