import { nameFromFields, queryArcgisGeoJson, textProp, type ArcgisQueryTuning } from '@/lib/backcountry/arcgis-geojson';
import { parseBackcountryBbox } from '@/lib/backcountry/parse-bbox';
import { bboxTouchesState } from '@/lib/backcountry/state-bbox';
import {
  njCloseToHomeDetail,
  njCloseToHomeKind,
  njConsumptionAdvisoryDetail,
  njOceanPrimeDetail,
  njPublicAccessDetail,
  njPublicAccessKind,
  njReefDetail,
  njSaltwaterDetail,
  njStockedRegulation,
  njStockedStreamDetail,
} from './fishing-detail';
import { emptyFishingGisLoad, pushFishingGisFeature } from './fishing-load-result';
import {
  FISHING_NORTH_JERSEY_TEST_BBOX,
  FISHING_SANDY_HOOK_TEST_BBOX,
  type FishingGisKind,
  type FishingGisLoadResult,
  type FishingGisProperties,
} from './fishing-gis-types';
import { NJ_CONSUMPTION_ADVISORY_URL, NJ_FW_FISHING_URL } from './fishing-source-meta';

export { FISHING_NORTH_JERSEY_TEST_BBOX, FISHING_SANDY_HOOK_TEST_BBOX };

export type NjFishingLoadOptions = { bbox: string; zoom: number };

const NJ_ADMIN_URL =
  'https://mapsdep.nj.gov/arcgis/rest/services/Features/Environmental_admin/MapServer';
const NJ_MON_URL = 'https://mapsdep.nj.gov/arcgis/rest/services/Features/Environmental_mon/MapServer';

const NJ_STOCKED_NOTE = 'NJDEP trout stocked waters, Division of Fish & Wildlife edition Feb 2022';
const NJ_CLOSE_HOME_NOTE = 'NJDEP Great Fishing Close to Home';
const NJ_PUBLIC_NOTE = 'NJDEP public shoreline access';
const NJ_SALT_NOTE = 'NJDEP saltwater fishing access, edition Feb 2022';
const NJ_OCEAN_NOTE = 'NJDEP ocean prime fishing areas';
const NJ_REEF_NOTE = 'NJDEP artificial reef sites';
const NJ_ADVISORY_NOTE = 'NJDEP fish consumption advisories';

const NJ_SPRING_STOCKING_URL = 'https://www.nj.gov/dep/fgw/trtinfo_spring.htm';

type Feature = GeoJSON.Feature<GeoJSON.Geometry, FishingGisProperties>;

function base(kind: string, objectId: string): { id: string; objectId: string } {
  return { id: `njf-${kind}-${objectId}`, objectId };
}

function props(
  kind: FishingGisKind,
  objectId: string,
  fields: Omit<FishingGisProperties, 'kind' | 'source' | 'state' | 'objectId'> & { objectId?: string },
): FishingGisProperties {
  return { kind, source: 'nj', state: 'NJ', objectId, ...fields };
}

function text(value: unknown): string {
  return textProp(value) ?? '';
}

function publicAccessWhere(zoom: number): string {
  const publicOnly = "(REVIEW_TYPE IS NULL OR REVIEW_TYPE = 'Public')";
  if (zoom >= 11) {
    return `${publicOnly} AND (PIER = 'Yes' OR BOATLNCH = 'Yes' OR FISHING = 'Yes')`;
  }
  return `${publicOnly} AND (PIER = 'Yes' OR BOATLNCH = 'Yes')`;
}

async function loadStockedStreams(bbox: [number, number, number, number], tuning: ArcgisQueryTuning): Promise<Feature[]> {
  const raw = await queryArcgisGeoJson({
    serviceRoot: NJ_ADMIN_URL,
    layerId: 35,
    where: '1=1',
    outFields: 'OBJECTID,NAME,GNIS_NAME,CLOSURES',
    tuning,
    bbox,
    resultRecordCount: 500,
    throwOnError: true,
  });
  return raw.flatMap((f): Feature[] => {
    if (!f.geometry) return [];
    const p = f.properties;
    const objectId = String(p.OBJECTID ?? '');
    const { id } = base('stocked_stream', objectId);
    const regulation = njStockedRegulation(p.CLOSURES);
    return [{
      type: 'Feature',
      id,
      geometry: f.geometry,
      properties: props('stocked_stream', objectId, {
        name: nameFromFields(p, ['NAME', 'GNIS_NAME'], 'Stocked trout stream'),
        href: NJ_SPRING_STOCKING_URL,
        detail: njStockedStreamDetail(p),
        ...(regulation ? { regulation } : {}),
        sourceNote: NJ_STOCKED_NOTE,
      }),
    }];
  });
}

async function loadStockedLakes(bbox: [number, number, number, number], tuning: ArcgisQueryTuning): Promise<Feature[]> {
  const raw = await queryArcgisGeoJson({
    serviceRoot: NJ_ADMIN_URL,
    layerId: 36,
    where: '1=1',
    outFields: 'OBJECTID,WATERBODY,GNIS_NAME,CLOSURES,ACRES',
    tuning,
    bbox,
    resultRecordCount: 500,
    throwOnError: true,
  });
  return raw.flatMap((f): Feature[] => {
    if (!f.geometry) return [];
    const p = f.properties;
    const objectId = String(p.OBJECTID ?? '');
    const { id } = base('stocked_lake', objectId);
    const acres = typeof p.ACRES === 'number' && p.ACRES > 0 ? `${Math.round(p.ACRES)} acres` : '';
    const regulation = njStockedRegulation(p.CLOSURES);
    return [{
      type: 'Feature',
      id,
      geometry: f.geometry,
      properties: props('stocked_lake', objectId, {
        name: nameFromFields(p, ['WATERBODY', 'GNIS_NAME'], 'Stocked trout lake'),
        href: NJ_SPRING_STOCKING_URL,
        detail: ['On NJ trout stocking list (schedule on NJ Fish & Wildlife site)', acres].filter(Boolean).join(' · '),
        ...(regulation ? { regulation } : {}),
        sourceNote: NJ_STOCKED_NOTE,
      }),
    }];
  });
}

async function loadCloseToHome(bbox: [number, number, number, number], tuning: ArcgisQueryTuning): Promise<Feature[]> {
  const raw = await queryArcgisGeoJson({
    serviceRoot: NJ_ADMIN_URL,
    layerId: 22,
    where: '1=1',
    outFields: 'OBJECTID,WATERBODY,NEAREST_TOWN,OWNER,OUTBOARD_ALLOWED,CAR_TOP_LAUNCH,BOAT_RAMP,PERMIT_REQ,ACRES',
    tuning,
    bbox,
    resultRecordCount: 2000,
    throwOnError: true,
  });
  return raw.flatMap((f): Feature[] => {
    if (!f.geometry) return [];
    const p = f.properties;
    const kind = njCloseToHomeKind(p);
    const objectId = String(p.OBJECTID ?? '');
    const { id } = base(kind, objectId);
    const town = text(p.NEAREST_TOWN);
    return [{
      type: 'Feature',
      id,
      geometry: f.geometry,
      properties: props(kind, objectId, {
        name: nameFromFields(p, ['WATERBODY'], 'Fishing water'),
        href: NJ_FW_FISHING_URL,
        ...(town ? { water: `${town}, NJ` } : {}),
        detail: njCloseToHomeDetail(p),
        sourceNote: NJ_CLOSE_HOME_NOTE,
      }),
    }];
  });
}

async function loadPublicAccess(
  bbox: [number, number, number, number],
  tuning: ArcgisQueryTuning,
  zoom: number,
): Promise<Feature[]> {
  const cap = zoom >= 11 ? 1000 : 800;
  const raw = await queryArcgisGeoJson({
    serviceRoot: NJ_ADMIN_URL,
    layerId: 7,
    where: publicAccessWhere(zoom),
    outFields: 'OBJECTID,FISHING,PIER,BOATLNCH,PARKING,ACCESS_TYP,MUN_LABEL,COUNTY_LAB,STREET',
    tuning,
    bbox,
    resultRecordCount: cap,
    throwOnError: true,
  });
  return raw.flatMap((f): Feature[] => {
    if (!f.geometry) return [];
    const p = f.properties;
    const kind = njPublicAccessKind(p);
    const objectId = String(p.OBJECTID ?? '');
    const { id } = base(kind, objectId);
    const street = text(p.STREET);
    return [{
      type: 'Feature',
      id,
      geometry: f.geometry,
      properties: props(kind, objectId, {
        name: street || nameFromFields(p, ['MUN_LABEL'], 'Public access'),
        href: NJ_FW_FISHING_URL,
        detail: njPublicAccessDetail(p),
        sourceNote: NJ_PUBLIC_NOTE,
      }),
    }];
  });
}

async function loadSaltwaterAccess(bbox: [number, number, number, number], tuning: ArcgisQueryTuning): Promise<Feature[]> {
  const raw = await queryArcgisGeoJson({
    serviceRoot: NJ_ADMIN_URL,
    layerId: 31,
    where: '1=1',
    outFields: 'OBJECTID,SITE_NAME,SITE_ADDRESS,SITE_CITY,COUNTY,SHORE_MODE',
    tuning,
    bbox,
    resultRecordCount: 2000,
    throwOnError: true,
  });
  return raw.flatMap((f): Feature[] => {
    if (!f.geometry) return [];
    const p = f.properties;
    const objectId = String(p.OBJECTID ?? '');
    const { id } = base('coastal_access', objectId);
    const city = text(p.SITE_CITY);
    return [{
      type: 'Feature',
      id,
      geometry: f.geometry,
      properties: props('coastal_access', objectId, {
        name: nameFromFields(p, ['SITE_NAME'], 'Saltwater access'),
        href: NJ_FW_FISHING_URL,
        ...(city ? { water: `${city}, NJ` } : {}),
        detail: njSaltwaterDetail(p),
        sourceNote: NJ_SALT_NOTE,
      }),
    }];
  });
}

async function loadOceanPrime(bbox: [number, number, number, number], tuning: ArcgisQueryTuning): Promise<Feature[]> {
  const raw = await queryArcgisGeoJson({
    serviceRoot: NJ_ADMIN_URL,
    layerId: 0,
    where: '1=1',
    outFields: 'OBJECTID,AREANAME,ALTNAME,DEPTHMIN,DEPTHMAX',
    tuning,
    bbox,
    resultRecordCount: 2000,
    throwOnError: true,
  });
  return raw.flatMap((f): Feature[] => {
    if (!f.geometry) return [];
    const p = f.properties;
    const objectId = String(p.OBJECTID ?? '');
    const { id } = base('ocean_fishing_area', objectId);
    return [{
      type: 'Feature',
      id,
      geometry: f.geometry,
      properties: props('ocean_fishing_area', objectId, {
        name: nameFromFields(p, ['AREANAME', 'ALTNAME'], 'Ocean fishing area'),
        href: NJ_FW_FISHING_URL,
        detail: njOceanPrimeDetail(p),
        sourceNote: NJ_OCEAN_NOTE,
      }),
    }];
  });
}

async function loadReefs(bbox: [number, number, number, number], tuning: ArcgisQueryTuning): Promise<Feature[]> {
  const raw = await queryArcgisGeoJson({
    serviceRoot: NJ_ADMIN_URL,
    layerId: 9,
    where: '1=1',
    outFields: 'OBJECTID,REEF_NAME,REEF_URL',
    tuning,
    bbox,
    resultRecordCount: 50,
    throwOnError: true,
  });
  return raw.flatMap((f): Feature[] => {
    if (!f.geometry) return [];
    const p = f.properties;
    const objectId = String(p.OBJECTID ?? '');
    const { id } = base('artificial_reef', objectId);
    const href = /^https?:\/\//i.test(text(p.REEF_URL)) ? text(p.REEF_URL).replace(/^http:\/\//i, 'https://') : NJ_FW_FISHING_URL;
    return [{
      type: 'Feature',
      id,
      geometry: f.geometry,
      properties: props('artificial_reef', objectId, {
        name: nameFromFields(p, ['REEF_NAME'], 'Artificial reef'),
        href,
        detail: njReefDetail(p),
        sourceNote: NJ_REEF_NOTE,
      }),
    }];
  });
}

async function loadConsumptionAdvisories(
  bbox: [number, number, number, number],
  tuning: ArcgisQueryTuning,
): Promise<Feature[]> {
  const raw = await queryArcgisGeoJson({
    serviceRoot: NJ_MON_URL,
    layerId: 1,
    where: '1=1',
    outFields: 'OBJECTID,WATERBODYNAME,DOCLINK,SITETYPE',
    tuning,
    bbox,
    resultRecordCount: 2000,
    throwOnError: true,
  });
  return raw.flatMap((f): Feature[] => {
    if (!f.geometry) return [];
    const p = f.properties;
    const objectId = String(p.OBJECTID ?? '');
    const { id } = base('fish_consumption_advisory', objectId);
    const doc = text(p.DOCLINK);
    const href = /^https?:\/\//i.test(doc) ? doc.replace(/^http:\/\//i, 'https://') : NJ_CONSUMPTION_ADVISORY_URL;
    return [{
      type: 'Feature',
      id,
      geometry: f.geometry,
      properties: props('fish_consumption_advisory', objectId, {
        name: nameFromFields(p, ['WATERBODYNAME'], 'Fish consumption advisory'),
        href,
        detail: njConsumptionAdvisoryDetail(p),
        sourceNote: NJ_ADVISORY_NOTE,
      }),
    }];
  });
}

/**
 * New Jersey (NJDEP). Any layer failing throws, so the route returns an uncached degraded result
 * instead of caching an empty map for 24 hours.
 */
export async function loadNjFishing(options: NjFishingLoadOptions): Promise<FishingGisLoadResult> {
  const bbox = parseBackcountryBbox(options.bbox);
  if (!bbox || !bboxTouchesState(bbox, 'NJ')) return emptyFishingGisLoad();

  const tuning: ArcgisQueryTuning = { zoom: options.zoom, bbox };
  const zoom = options.zoom;

  const [
    stockedStreams,
    stockedLakes,
    closeToHome,
    publicAccess,
    saltwater,
    ocean,
    reefs,
    advisories,
  ] = await Promise.all([
    zoom >= 10 ? loadStockedStreams(bbox, tuning) : Promise.resolve([]),
    zoom >= 9 ? loadStockedLakes(bbox, tuning) : Promise.resolve([]),
    zoom >= 8 ? loadCloseToHome(bbox, tuning) : Promise.resolve([]),
    zoom >= 8 ? loadPublicAccess(bbox, tuning, zoom) : Promise.resolve([]),
    zoom >= 8 ? loadSaltwaterAccess(bbox, tuning) : Promise.resolve([]),
    zoom >= 9 ? loadOceanPrime(bbox, tuning) : Promise.resolve([]),
    zoom >= 9 ? loadReefs(bbox, tuning) : Promise.resolve([]),
    zoom >= 8 ? loadConsumptionAdvisories(bbox, tuning) : Promise.resolve([]),
  ]);

  const result = emptyFishingGisLoad();
  for (const feature of [
    ...stockedStreams,
    ...stockedLakes,
    ...closeToHome,
    ...publicAccess,
    ...saltwater,
    ...ocean,
    ...reefs,
    ...advisories,
  ]) {
    pushFishingGisFeature(result, feature);
  }
  return result;
}

export function njFishingActiveForBbox(bbox: string): boolean {
  const parsed = parseBackcountryBbox(bbox);
  return Boolean(parsed && bboxTouchesState(parsed, 'NJ'));
}