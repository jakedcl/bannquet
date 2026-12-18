import { nameFromFields, queryArcgisGeoJson, textProp, type ArcgisQueryTuning } from '@/lib/backcountry/arcgis-geojson';
import { parseBackcountryBbox } from '@/lib/backcountry/parse-bbox';
import { bboxTouchesState } from '@/lib/backcountry/state-bbox';
import {
  riAccessDetail,
  riAccessKind,
  riCrmcDetail,
  riStockedLakeDetail,
  riStockedStreamDetail,
  riStockingPointDetail,
} from './fishing-detail';
import { emptyFishingGisLoad, pushFishingGisFeature } from './fishing-load-result';
import {
  FISHING_RHODE_ISLAND_TEST_BBOX,
  type FishingGisLoadResult,
  type FishingGisProperties,
} from './fishing-gis-types';
import { RI_DEM_FISHING_URL } from './fishing-source-meta';

export { FISHING_RHODE_ISLAND_TEST_BBOX };

export type RiFishingLoadOptions = { bbox: string; zoom: number };

const RI_SERVICE =
  'https://risegis.ri.gov/hosting/rest/services/ridem/Outdoor_Recreation_Map_v4/FeatureServer';

const ACCESS_NOTE = 'RI DEM fishing access (Outdoor Recreation Map v4)';
const CRMC_NOTE = 'RI DEM CRMC shoreline access (same map)';
const STOCK_POINT_NOTE = 'RI DEM trout stocking points (same map)';
const STOCK_RIVER_NOTE = 'RI DEM trout-stocked rivers (same map)';
const STOCK_LAKE_NOTE = 'RI DEM trout-stocked lakes (same map)';

type Feature = GeoJSON.Feature<GeoJSON.Geometry, FishingGisProperties>;

function text(value: unknown): string {
  return textProp(value) ?? '';
}

function riProps(
  kind: FishingGisProperties['kind'],
  objectId: string,
  rest: Omit<FishingGisProperties, 'kind' | 'source' | 'state' | 'objectId'>,
): FishingGisProperties {
  return { kind, source: 'ri', state: 'RI', objectId, ...rest };
}

function riBboxIsBulk(bbox: [number, number, number, number]): boolean {
  return (bbox[2] - bbox[0]) * (bbox[3] - bbox[1]) > 0.32;
}

/** Nearly-statewide views ease simplification so payloads stay under budget. */
function riTuning(
  bbox: [number, number, number, number],
  zoom: number,
  geometry: 'point' | 'line' | 'fill' = 'point',
  wideViewport = false,
): ArcgisQueryTuning {
  const bulk = riBboxIsBulk(bbox);
  if (wideViewport) {
    const offsetScale = geometry === 'point' ? 3 : geometry === 'line' ? 8 : 9;
    return { zoom: 8, bbox, offsetScale };
  }
  if (!bulk || zoom < 11) return { zoom, bbox };
  const offsetScale = geometry === 'point' ? 2.25 : 4;
  if (geometry === 'point') return { zoom: 9, bbox, offsetScale };
  return { zoom: 8, bbox, offsetScale: 6 };
}

async function loadAccess(
  bbox: [number, number, number, number],
  tuning: ArcgisQueryTuning,
  cap = 500,
): Promise<Feature[]> {
  const raw = await queryArcgisGeoJson({
    serviceRoot: RI_SERVICE,
    layerId: 1,
    where: '1=1',
    outFields: 'OBJECTID,ID,NAME,TYPE,Wat_Ttp,RMP_CNS,RMP_CND,PARK,RSTRCTN',
    tuning,
    bbox,
    resultRecordCount: cap,
    throwOnError: true,
  });
  return raw.flatMap((f): Feature[] => {
    if (!f.geometry) return [];
    const p = f.properties;
    const objectId = String(p.ID ?? p.OBJECTID ?? '');
    const kind = riAccessKind(p);
    return [{
      type: 'Feature',
      id: `rif-${kind}-${objectId}`,
      geometry: f.geometry,
      properties: riProps(kind, objectId, {
        name: nameFromFields(p, ['NAME'], 'Fishing access'),
        href: RI_DEM_FISHING_URL,
        detail: riAccessDetail(p),
        sourceNote: ACCESS_NOTE,
        sourceWaterType: text(p.Wat_Ttp) || undefined,
      }),
    }];
  });
}

async function loadCrmc(
  bbox: [number, number, number, number],
  tuning: ArcgisQueryTuning,
  cap = 500,
): Promise<Feature[]> {
  const raw = await queryArcgisGeoJson({
    serviceRoot: RI_SERVICE,
    layerId: 2,
    where: '1=1',
    outFields: 'OBJECTID,Name,Town,Means_of_A',
    tuning,
    bbox,
    resultRecordCount: cap,
    throwOnError: true,
  });
  return raw.flatMap((f): Feature[] => {
    if (!f.geometry) return [];
    const p = f.properties;
    const objectId = String(p.OBJECTID ?? '');
    const town = text(p.Town);
    return [{
      type: 'Feature',
      id: `rif-coastal_access-${objectId}`,
      geometry: f.geometry,
      properties: riProps('coastal_access', objectId, {
        name: nameFromFields(p, ['Name'], 'Shoreline access'),
        href: RI_DEM_FISHING_URL,
        ...(town ? { water: `${town}, RI` } : {}),
        detail: riCrmcDetail(p),
        sourceNote: CRMC_NOTE,
      }),
    }];
  });
}

async function loadStockingPoints(bbox: [number, number, number, number], tuning: ArcgisQueryTuning): Promise<Feature[]> {
  const raw = await queryArcgisGeoJson({
    serviceRoot: RI_SERVICE,
    layerId: 3,
    where: '1=1',
    outFields: 'OBJECTID,Location,STK20',
    tuning,
    bbox,
    resultRecordCount: 300,
    throwOnError: true,
  });
  return raw.flatMap((f): Feature[] => {
    if (!f.geometry) return [];
    const p = f.properties;
    const objectId = String(p.OBJECTID ?? '');
    return [{
      type: 'Feature',
      id: `rif-stocked_water-${objectId}`,
      geometry: f.geometry,
      properties: riProps('stocked_water', objectId, {
        name: nameFromFields(p, ['Location'], 'Trout stocking site'),
        href: RI_DEM_FISHING_URL,
        detail: riStockingPointDetail(p),
        sourceNote: STOCK_POINT_NOTE,
      }),
    }];
  });
}

async function loadStockedRivers(
  bbox: [number, number, number, number],
  zoom: number,
  wideViewport: boolean,
): Promise<Feature[]> {
  const raw = await queryArcgisGeoJson({
    serviceRoot: RI_SERVICE,
    layerId: 4,
    where: '1=1',
    outFields: 'OBJECTID,NAME,Trout',
    tuning: riTuning(bbox, zoom, 'line', wideViewport),
    bbox,
    resultRecordCount: 300,
    throwOnError: true,
  });
  return raw.flatMap((f): Feature[] => {
    if (!f.geometry) return [];
    const p = f.properties;
    const objectId = String(p.OBJECTID ?? '');
    return [{
      type: 'Feature',
      id: `rif-stocked_stream-${objectId}`,
      geometry: f.geometry,
      properties: riProps('stocked_stream', objectId, {
        name: nameFromFields(p, ['NAME'], 'Stocked trout river'),
        href: RI_DEM_FISHING_URL,
        detail: riStockedStreamDetail(p),
        sourceNote: STOCK_RIVER_NOTE,
      }),
    }];
  });
}

async function loadStockedLakes(
  bbox: [number, number, number, number],
  zoom: number,
  wideViewport: boolean,
): Promise<Feature[]> {
  const raw = await queryArcgisGeoJson({
    serviceRoot: RI_SERVICE,
    layerId: 5,
    where: '1=1',
    outFields: 'OBJECTID,NAME,Trout_Stk,ACRES,BoatRamp',
    tuning: riTuning(bbox, zoom, 'fill', wideViewport),
    bbox,
    resultRecordCount: 200,
    throwOnError: true,
  });
  return raw.flatMap((f): Feature[] => {
    if (!f.geometry) return [];
    const p = f.properties;
    const objectId = String(p.OBJECTID ?? '');
    return [{
      type: 'Feature',
      id: `rif-stocked_lake-${objectId}`,
      geometry: f.geometry,
      properties: riProps('stocked_lake', objectId, {
        name: nameFromFields(p, ['NAME'], 'Stocked trout lake'),
        href: RI_DEM_FISHING_URL,
        detail: riStockedLakeDetail(p),
        sourceNote: STOCK_LAKE_NOTE,
      }),
    }];
  });
}

/** Access + CRMC only — for saltwater GIS so stocking layers cannot zero out the state. */
export async function loadRiFishingSaltwaterAccess(
  options: RiFishingLoadOptions,
): Promise<FishingGisLoadResult> {
  const bbox = parseBackcountryBbox(options.bbox);
  if (!bbox || !bboxTouchesState(bbox, 'RI')) return emptyFishingGisLoad();

  const zoom = options.zoom;
  const bulkViewport = riBboxIsBulk(bbox);
  const quietPoints = bulkViewport && zoom >= 10;
  const tuning = riTuning(bbox, zoom, 'point', quietPoints);
  const pointCap = quietPoints ? 400 : 500;

  const result = emptyFishingGisLoad();
  if (zoom < 8) return result;

  const access = await loadAccess(bbox, tuning, pointCap).catch(() => [] as Feature[]);
  const crmc = await loadCrmc(bbox, tuning, pointCap).catch(() => [] as Feature[]);
  for (const feature of [...access, ...crmc]) {
    pushFishingGisFeature(result, feature);
  }
  return result;
}

/** Rhode Island (RI DEM). Any layer failing throws so the route returns an uncached degraded result. */
export async function loadRiFishing(options: RiFishingLoadOptions): Promise<FishingGisLoadResult> {
  const bbox = parseBackcountryBbox(options.bbox);
  if (!bbox || !bboxTouchesState(bbox, 'RI')) return emptyFishingGisLoad();

  const zoom = options.zoom;
  const bulkViewport = riBboxIsBulk(bbox);
  const quietPoints = bulkViewport && zoom >= 10;
  const tuning = riTuning(bbox, zoom, 'point', quietPoints);
  const pointCap = quietPoints ? 400 : 500;

  const [access, crmc, stockPts, rivers, lakes] = await Promise.all([
    zoom >= 8 ? loadAccess(bbox, tuning, pointCap) : Promise.resolve([]),
    zoom >= 8 ? loadCrmc(bbox, tuning, pointCap) : Promise.resolve([]),
    // API routes pass the zoom bucket (client 11 → bucket 10); duplicate stocking dots are hidden in wide views.
    zoom >= 8 && !(bulkViewport && zoom >= 10) ? loadStockingPoints(bbox, tuning) : Promise.resolve([]),
    zoom >= 10 ? loadStockedRivers(bbox, zoom, quietPoints) : Promise.resolve([]),
    zoom >= 9 ? loadStockedLakes(bbox, zoom, quietPoints) : Promise.resolve([]),
  ]);

  const result = emptyFishingGisLoad();
  for (const feature of [...access, ...crmc, ...stockPts, ...rivers, ...lakes]) {
    pushFishingGisFeature(result, feature);
  }
  return result;
}

export function riFishingActiveForBbox(bbox: string): boolean {
  const parsed = parseBackcountryBbox(bbox);
  return Boolean(parsed && bboxTouchesState(parsed, 'RI'));
}