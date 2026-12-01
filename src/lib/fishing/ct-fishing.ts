import { nameFromFields, queryArcgisGeoJson, textProp, type ArcgisQueryTuning } from '@/lib/backcountry/arcgis-geojson';
import { parseBackcountryBbox } from '@/lib/backcountry/parse-bbox';
import { bboxTouchesState } from '@/lib/backcountry/state-bbox';
import {
  ctCoastalDetail,
  ctEnhancedFishingDetail,
  ctFmaDetail,
  ctFmaRegulation,
  ctLaunchDetail,
  ctLaunchKind,
  ctStockedLakeDetail,
  ctStockedStreamDetail,
} from './fishing-detail';
import { emptyFishingGisLoad, pushFishingGisFeature } from './fishing-load-result';
import {
  FISHING_FARMINGTON_TEST_BBOX,
  type FishingGisLoadResult,
  type FishingGisProperties,
} from './fishing-gis-types';
import { CT_DEEP_FISHING_URL } from './fishing-source-meta';

export { FISHING_FARMINGTON_TEST_BBOX };

export type CtFishingLoadOptions = { bbox: string; zoom: number };

const CT_ORG = 'https://services1.arcgis.com/FjPcSmEFuDYlIdKC/arcgis/rest/services';

const LAUNCH_URL = `${CT_ORG}/Connecticut_DEEP_Boat_Launches/FeatureServer`;
const STOCKED_STREAMS_URL = `${CT_ORG}/Connecticut_Stocked_Streams/FeatureServer`;
const STOCKED_LAKES_URL = `${CT_ORG}/Connecticut_Stocked_Lakes/FeatureServer`;
const FMA_URL = `${CT_ORG}/Fisheries_management_Areas/FeatureServer`;
const COASTAL_URL = `${CT_ORG}/CT_Coastal_Public_Access_Sites/FeatureServer`;
const ENHANCED_URL = `${CT_ORG}/Enhanced_Fishing_1/FeatureServer`;

const LAUNCH_NOTE = 'CT DEEP boat launches (trailered and cartop combined)';
const STOCKED_NOTE = 'CT DEEP stocked trout waters (current-season dates when active)';
const FMA_NOTE = 'CT DEEP fisheries management areas';
const COASTAL_NOTE = 'CT DEEP coastal public access sites';
const ENHANCED_NOTE = 'CT DEEP enhanced fishing opportunities';

type Feature = GeoJSON.Feature<GeoJSON.Geometry, FishingGisProperties>;

function text(value: unknown): string {
  return textProp(value) ?? '';
}

function ctProps(
  kind: FishingGisProperties['kind'],
  objectId: string,
  rest: Omit<FishingGisProperties, 'kind' | 'source' | 'state' | 'objectId'>,
): FishingGisProperties {
  return { kind, source: 'ct', state: 'CT', objectId, ...rest };
}

function officialCtLink(value: unknown, fallback = CT_DEEP_FISHING_URL): string {
  const link = text(value);
  if (/^https?:\/\/(www\.)?(portal\.ct\.gov|ctdeep)/i.test(link)) {
    return link.replace(/^http:\/\//i, 'https://');
  }
  return fallback;
}

async function loadLaunches(bbox: [number, number, number, number], tuning: ArcgisQueryTuning): Promise<Feature[]> {
  const raw = await queryArcgisGeoJson({
    serviceRoot: LAUNCH_URL,
    layerId: 0,
    where: '1=1',
    outFields: 'OBJECTID,ACCESS_ID,LAUNCHNAME,LAUNCHTYPE,LINK',
    tuning,
    bbox,
    resultRecordCount: 500,
    throwOnError: true,
  });
  return raw.flatMap((f): Feature[] => {
    if (!f.geometry) return [];
    const p = f.properties;
    const kind = ctLaunchKind(p);
    const objectId = String(p.ACCESS_ID ?? p.OBJECTID ?? '');
    return [{
      type: 'Feature',
      id: `ctf-${kind}-${objectId}`,
      geometry: f.geometry,
      properties: ctProps(kind, objectId, {
        name: nameFromFields(p, ['LAUNCHNAME'], 'Boat launch'),
        href: officialCtLink(p.LINK),
        detail: ctLaunchDetail(p),
        sourceNote: LAUNCH_NOTE,
      }),
    }];
  });
}

async function loadStockedStreams(bbox: [number, number, number, number], tuning: ArcgisQueryTuning): Promise<Feature[]> {
  const raw = await queryArcgisGeoJson({
    serviceRoot: STOCKED_STREAMS_URL,
    layerId: 0,
    where: "STOCKING_TABLE_ACTIVE_SITE = 'Y'",
    outFields:
      'OBJECTID,STREAMS_WATERBODY,STREAMS_MAP_LINK,STOCKING_TABLE_STOCKDATE,STOCKING_TABLE_MGT,STOCKING_TABLE_TOWN,STOCKING_TABLE_COUNTY',
    tuning,
    bbox,
    resultRecordCount: 500,
    throwOnError: true,
  });
  return raw.flatMap((f): Feature[] => {
    if (!f.geometry) return [];
    const p = f.properties;
    const objectId = String(p.OBJECTID ?? '');
    const town = text(p.STOCKING_TABLE_TOWN);
    return [{
      type: 'Feature',
      id: `ctf-stocked_stream-${objectId}`,
      geometry: f.geometry,
      properties: ctProps('stocked_stream', objectId, {
        name: nameFromFields(p, ['STREAMS_WATERBODY'], 'Stocked stream'),
        href: officialCtLink(p.STREAMS_MAP_LINK, CT_DEEP_FISHING_URL),
        ...(town ? { water: `${town}, CT` } : {}),
        detail: ctStockedStreamDetail(p),
        sourceNote: STOCKED_NOTE,
      }),
    }];
  });
}

async function loadStockedLakes(bbox: [number, number, number, number], tuning: ArcgisQueryTuning): Promise<Feature[]> {
  const raw = await queryArcgisGeoJson({
    serviceRoot: STOCKED_LAKES_URL,
    layerId: 0,
    where: "STOCKING_TABLE_ACTIVE_SITE = 'Y'",
    outFields:
      'OBJECTID,LAKES_WATERBODY,LAKES_MAP_LINK,STOCKING_TABLE_STOCKDATE,STOCKING_TABLE_MGT,STOCKING_TABLE_TOWN,STOCKING_TABLE_COUNTY',
    tuning,
    bbox,
    resultRecordCount: 500,
    throwOnError: true,
  });
  return raw.flatMap((f): Feature[] => {
    if (!f.geometry) return [];
    const p = f.properties;
    const objectId = String(p.OBJECTID ?? '');
    const town = text(p.STOCKING_TABLE_TOWN);
    return [{
      type: 'Feature',
      id: `ctf-stocked_lake-${objectId}`,
      geometry: f.geometry,
      properties: ctProps('stocked_lake', objectId, {
        name: nameFromFields(p, ['LAKES_WATERBODY'], 'Stocked lake'),
        href: officialCtLink(p.LAKES_MAP_LINK),
        ...(town ? { water: `${town}, CT` } : {}),
        detail: ctStockedLakeDetail(p),
        sourceNote: STOCKED_NOTE,
      }),
    }];
  });
}

function fmaLineCap(zoom: number): number {
  if (zoom >= 12) return 400;
  if (zoom >= 11) return 180;
  return 80;
}

async function loadFmaLines(
  bbox: [number, number, number, number],
  tuning: ArcgisQueryTuning,
  zoom: number,
): Promise<Feature[]> {
  const raw = await queryArcgisGeoJson({
    serviceRoot: FMA_URL,
    layerId: 0,
    where: '1=1',
    outFields: 'OBJECTID,STREAM,FISH_TYPE,MGMT_AREA,COMMENT',
    tuning,
    bbox,
    resultRecordCount: fmaLineCap(zoom),
    throwOnError: true,
  });
  return raw.flatMap((f): Feature[] => {
    if (!f.geometry) return [];
    const p = f.properties;
    const objectId = String(p.OBJECTID ?? '');
    const regulation = ctFmaRegulation(p);
    return [{
      type: 'Feature',
      id: `ctf-special_regulation-${objectId}`,
      geometry: f.geometry,
      properties: ctProps('special_regulation', objectId, {
        name: nameFromFields(p, ['STREAM', 'MGMT_AREA'], 'Fisheries management area'),
        href: CT_DEEP_FISHING_URL,
        detail: ctFmaDetail(p),
        ...(regulation ? { regulation } : {}),
        sourceNote: FMA_NOTE,
      }),
    }];
  });
}

async function loadFmaLakes(bbox: [number, number, number, number], tuning: ArcgisQueryTuning): Promise<Feature[]> {
  const raw = await queryArcgisGeoJson({
    serviceRoot: FMA_URL,
    layerId: 1,
    where: '1=1',
    outFields: 'OBJECTID,LAKE,FISH_TYPE,MGMT_AREA,COMMENT',
    tuning,
    bbox,
    resultRecordCount: 600,
    throwOnError: true,
  });
  return raw.flatMap((f): Feature[] => {
    if (!f.geometry) return [];
    const p = f.properties;
    const objectId = String(p.OBJECTID ?? '');
    const regulation = ctFmaRegulation(p);
    return [{
      type: 'Feature',
      id: `ctf-special_regulation_lake-${objectId}`,
      geometry: f.geometry,
      properties: ctProps('special_regulation_lake', objectId, {
        name: nameFromFields(p, ['LAKE', 'MGMT_AREA'], 'Management lake'),
        href: CT_DEEP_FISHING_URL,
        detail: ctFmaDetail(p),
        ...(regulation ? { regulation } : {}),
        sourceNote: FMA_NOTE,
      }),
    }];
  });
}

async function loadCoastal(bbox: [number, number, number, number], tuning: ArcgisQueryTuning): Promise<Feature[]> {
  const raw = await queryArcgisGeoJson({
    serviceRoot: COASTAL_URL,
    layerId: 0,
    where: '1=1',
    outFields: 'FID,SiteName,Town,SiteAddres,Fee,Directions,SiteWebsit,MapLink',
    tuning,
    bbox,
    resultRecordCount: 2000,
    throwOnError: true,
  });
  return raw.flatMap((f): Feature[] => {
    if (!f.geometry) return [];
    const p = f.properties;
    const objectId = String(p.FID ?? p.OBJECTID ?? '');
    const href = officialCtLink(p.SiteWebsit) !== CT_DEEP_FISHING_URL ? officialCtLink(p.SiteWebsit) : officialCtLink(p.MapLink);
    const town = text(p.Town);
    return [{
      type: 'Feature',
      id: `ctf-coastal_access-${objectId}`,
      geometry: f.geometry,
      properties: ctProps('coastal_access', objectId, {
        name: nameFromFields(p, ['SiteName'], 'Coastal access'),
        href,
        ...(town ? { water: `${town}, CT` } : {}),
        detail: ctCoastalDetail(p),
        sourceNote: COASTAL_NOTE,
      }),
    }];
  });
}

async function loadEnhanced(bbox: [number, number, number, number], tuning: ArcgisQueryTuning): Promise<Feature[]> {
  const raw = await queryArcgisGeoJson({
    serviceRoot: ENHANCED_URL,
    layerId: 0,
    where: "ONWEBGUIDE = 'Y'",
    outFields: 'FID,OBJECTID,SITENAME,County,City,Owner,CAG_Link',
    tuning,
    bbox,
    resultRecordCount: 200,
    throwOnError: true,
  });
  return raw.flatMap((f): Feature[] => {
    if (!f.geometry) return [];
    const p = f.properties;
    const objectId = String(p.FID ?? p.OBJECTID ?? '');
    const city = text(p.City);
    return [{
      type: 'Feature',
      id: `ctf-best_fishing_lake-${objectId}`,
      geometry: f.geometry,
      properties: ctProps('best_fishing_lake', objectId, {
        name: nameFromFields(p, ['SITENAME'], 'Enhanced fishing site'),
        href: officialCtLink(p.CAG_Link),
        ...(city ? { water: `${city}, CT` } : {}),
        detail: ctEnhancedFishingDetail(p),
        sourceNote: ENHANCED_NOTE,
      }),
    }];
  });
}

/**
 * Connecticut (CT DEEP). Any layer failing throws, so the route returns an uncached degraded result.
 */
export async function loadCtFishing(options: CtFishingLoadOptions): Promise<FishingGisLoadResult> {
  const bbox = parseBackcountryBbox(options.bbox);
  if (!bbox || !bboxTouchesState(bbox, 'CT')) return emptyFishingGisLoad();

  const tuning: ArcgisQueryTuning = { zoom: options.zoom, bbox };
  const zoom = options.zoom;

  const [launches, streams, lakes, fmaLines, fmaLakes, coastal, enhanced] = await Promise.all([
    zoom >= 8 ? loadLaunches(bbox, tuning) : Promise.resolve([]),
    zoom >= 10 ? loadStockedStreams(bbox, tuning) : Promise.resolve([]),
    zoom >= 9 ? loadStockedLakes(bbox, tuning) : Promise.resolve([]),
    zoom >= 10 ? loadFmaLines(bbox, tuning, zoom) : Promise.resolve([]),
    zoom >= 9 ? loadFmaLakes(bbox, tuning) : Promise.resolve([]),
    zoom >= 8 ? loadCoastal(bbox, tuning) : Promise.resolve([]),
    zoom >= 9 ? loadEnhanced(bbox, tuning) : Promise.resolve([]),
  ]);

  const result = emptyFishingGisLoad();
  for (const feature of [...launches, ...streams, ...lakes, ...fmaLines, ...fmaLakes, ...coastal, ...enhanced]) {
    pushFishingGisFeature(result, feature);
  }
  return result;
}

export function ctFishingActiveForBbox(bbox: string): boolean {
  const parsed = parseBackcountryBbox(bbox);
  return Boolean(parsed && bboxTouchesState(parsed, 'CT'));
}