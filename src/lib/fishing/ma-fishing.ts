import { nameFromFields, queryArcgisGeoJson, type ArcgisQueryTuning } from '@/lib/backcountry/arcgis-geojson';
import { parseBackcountryBbox } from '@/lib/backcountry/parse-bbox';
import { bboxTouchesState } from '@/lib/backcountry/state-bbox';
import { MA_LICENSE_URL } from '@/lib/backcountry/sources';
import { maOfbaDetail, maOfbaKind, maStockingStatus } from './fishing-detail';
import { emptyFishingGisLoad, pushFishingGisFeature } from './fishing-load-result';
import {
  FISHING_BERKSHIRES_TEST_BBOX,
  type FishingGisLoadResult,
  type FishingGisProperties,
} from './fishing-gis-types';

export { FISHING_BERKSHIRES_TEST_BBOX };

export type MaFishingLoadOptions = { bbox: string; zoom: number };

const CFR_URL = 'https://arcgisserver.digital.mass.gov/arcgisserver/rest/services/AGOL/DFW_CFR/FeatureServer';
const OFBA_URL =
  'https://services1.arcgis.com/hGdibHYSPO59RG1h/arcgis/rest/services/Office_of_Fishing_and_Boating_Access_Sites/FeatureServer';
const STOCKING_URL =
  'https://services1.arcgis.com/7iJyYTjCtKsZS1LR/arcgis/rest/services/Stocking_Waterbodies_(Joined_View)/FeatureServer';

export const MA_STOCKING_INFO_URL = 'https://www.mass.gov/info-details/trout-stocking-report';

const CFR_NOTE = 'MassWildlife Coldwater Fisheries Resources (mapped from fish samples, no date published)';
const OFBA_NOTE = 'MassWildlife Office of Fishing & Boating Access (layer dated May 2026)';
const STOCKING_NOTE = 'MassWildlife trout stocking map (current season)';

type Feature = GeoJSON.Feature<GeoJSON.Geometry, FishingGisProperties>;

function base(id: string, objectId: string) {
  return { type: 'Feature' as const, id, objectId, source: 'ma' as const, state: 'MA' as const };
}

async function loadCfr(bbox: [number, number, number, number], tuning: ArcgisQueryTuning): Promise<Feature[]> {
  const raw = await queryArcgisGeoJson({
    serviceRoot: CFR_URL,
    layerId: 0,
    where: '1=1',
    outFields: 'OBJECTID,STREAMNAME,SARIS_ID',
    tuning,
    bbox,
    resultRecordCount: 2000,
    throwOnError: true,
  });
  return raw.flatMap((f) => {
    if (!f.geometry) return [];
    const objectId = String(f.properties.OBJECTID ?? '');
    const b = base(`maf-trout_stream-${objectId}`, objectId);
    const name = nameFromFields(f.properties, ['STREAMNAME'], 'Coldwater stream');
    return [{
      type: b.type,
      id: b.id,
      geometry: f.geometry,
      properties: {
        kind: 'trout_stream' as const,
        name,
        source: b.source,
        state: b.state,
        href: MA_LICENSE_URL,
        objectId,
        detail: 'Coldwater fishery (cold-water species found in fish samples)',
        sourceNote: CFR_NOTE,
      },
    }];
  });
}

async function loadOfba(bbox: [number, number, number, number], tuning: ArcgisQueryTuning): Promise<Feature[]> {
  const raw = await queryArcgisGeoJson({
    serviceRoot: OFBA_URL,
    layerId: 0,
    where: '1=1',
    outFields:
      'OBJECTID,FACNAME,FACILITY_TYPE,RAMPTYPE,TOWN,OFBA_ID,PONDMAP_LINK,FEE,RESTRICTED,PARKING,COMMENTS,COASTAL_ACCESS,BARRIER_FREE',
    tuning,
    bbox,
    resultRecordCount: 2000,
    throwOnError: true,
  });
  return raw.flatMap((f) => {
    if (!f.geometry) return [];
    const props = f.properties;
    const objectId = String(props.OFBA_ID ?? props.OBJECTID ?? '');
    const kind = maOfbaKind(props);
    const b = base(`maf-${kind}-${objectId}`, objectId);
    const detail = maOfbaDetail(props);
    const town = typeof props.TOWN === 'string' ? props.TOWN.trim() : '';
    const pondMap = typeof props.PONDMAP_LINK === 'string' && /^https:\/\/www\.mass\.gov\//.test(props.PONDMAP_LINK.trim())
      ? props.PONDMAP_LINK.trim()
      : MA_LICENSE_URL;
    return [{
      type: b.type,
      id: b.id,
      geometry: f.geometry,
      properties: {
        kind,
        name: nameFromFields(props, ['FACNAME'], 'Access site'),
        source: b.source,
        state: b.state,
        href: pondMap,
        objectId,
        ...(town ? { water: `${town}, MA` } : {}),
        ...(detail ? { detail } : {}),
        sourceNote: OFBA_NOTE,
        sourceWaterType:
          typeof props.COASTAL_ACCESS === 'string' && props.COASTAL_ACCESS.trim()
            ? props.COASTAL_ACCESS.trim()
            : undefined,
      },
    }];
  });
}

async function loadStocking(
  bbox: [number, number, number, number],
  tuning: ArcgisQueryTuning,
  nowMs: number,
): Promise<Feature[]> {
  const raw = await queryArcgisGeoJson({
    serviceRoot: STOCKING_URL,
    layerId: 1,
    // Only waterbodies on this season's plan. Planned = N is left off: the data does not say more.
    where: "Planned = 'Y'",
    outFields: 'OBJECTID,Waterbody,Alt_name,Town_1,Season,District,Planned,Stocked_Date_min,join_count',
    tuning,
    bbox,
    resultRecordCount: 2000,
    throwOnError: true,
  });
  return raw.flatMap((f) => {
    if (!f.geometry) return [];
    const props = f.properties;
    const status = maStockingStatus(props, nowMs);
    if (!status) return [];
    const objectId = String(props.OBJECTID ?? props.ObjectId_1 ?? '');
    const b = base(`maf-${status.kind}-${objectId}`, objectId);
    const town = typeof props.Town_1 === 'string' ? props.Town_1.trim() : '';
    return [{
      type: b.type,
      id: b.id,
      geometry: f.geometry,
      properties: {
        kind: status.kind,
        name: nameFromFields(props, ['Waterbody', 'Alt_name'], 'Stocked water'),
        source: b.source,
        state: b.state,
        href: MA_STOCKING_INFO_URL,
        objectId,
        ...(town ? { water: `${town}, MA` } : {}),
        detail: status.detail,
        sourceNote: STOCKING_NOTE,
      },
    }];
  });
}

/** OFBA only — for saltwater GIS so CFR/stocking failures do not drop Massachusetts access. */
export async function loadMaFishingSaltwaterAccess(
  options: MaFishingLoadOptions,
): Promise<FishingGisLoadResult> {
  const bbox = parseBackcountryBbox(options.bbox);
  if (!bbox || !bboxTouchesState(bbox, 'MA')) return emptyFishingGisLoad();
  if (options.zoom < 8) return emptyFishingGisLoad();

  const tuning: ArcgisQueryTuning = { zoom: options.zoom, bbox };
  const ofba = await loadOfba(bbox, tuning).catch(() => [] as Feature[]);
  const result = emptyFishingGisLoad();
  for (const feature of ofba) pushFishingGisFeature(result, feature);
  return result;
}

/**
 * Massachusetts. Any layer failing throws, so the route returns an uncached degraded result
 * instead of caching "no stocking" for hours.
 */
export async function loadMaFishing(options: MaFishingLoadOptions): Promise<FishingGisLoadResult> {
  const bbox = parseBackcountryBbox(options.bbox);
  if (!bbox || !bboxTouchesState(bbox, 'MA')) return emptyFishingGisLoad();

  const tuning: ArcgisQueryTuning = { zoom: options.zoom, bbox };
  const now = Date.now();
  const [cfr, ofba, stocking] = await Promise.all([
    options.zoom >= 10 ? loadCfr(bbox, tuning) : Promise.resolve([]),
    options.zoom >= 8 ? loadOfba(bbox, tuning) : Promise.resolve([]),
    options.zoom >= 8 ? loadStocking(bbox, tuning, now) : Promise.resolve([]),
  ]);

  const result = emptyFishingGisLoad();
  for (const feature of [...cfr, ...ofba, ...stocking]) pushFishingGisFeature(result, feature);
  return result;
}

export function maFishingActiveForBbox(bbox: string): boolean {
  const parsed = parseBackcountryBbox(bbox);
  return Boolean(parsed && bboxTouchesState(parsed, 'MA'));
}
