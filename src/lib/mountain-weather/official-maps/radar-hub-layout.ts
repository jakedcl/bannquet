import type { OfficialMapCard, OfficialMapsBundle } from '@/lib/mountain-weather/official-maps/types';
import { flattenOfficialMapCards } from '@/lib/mountain-weather/official-maps/source-groups';

/** Forecast maps tucked under More maps (Northeast NDFD + local ERH QPF). */
export const RADAR_MORE_FORECAST_IDS: readonly string[] = [
  'erh-gis-qpf',
  'ndfd-ne-qpf',
  'ndfd-ne-windgust',
  'ndfd-ne-wx',
  'ndfd-ne-maxt',
  'ndfd-ne-mint',
];

/** Primary snowfall and snow depth maps directly under Live radar. */
export const RADAR_PRIMARY_SNOW_IDS: readonly string[] = [
  'nws-event-total-snow',
  'erh-gis-snow',
  'ndfd-ne-snowamt',
  'nws-car-storm-northwoods',
  'nws-car-storm-greenville',
  'nws-car-storm-bangor',
];

export const RADAR_MORE_SATELLITE_IDS: readonly string[] = [
  'goes19-ne-goes-sandwich',
  'goes19-ne-goes-ir13',
  'goes19-ne-goes-wv08',
];

export const RADAR_MORE_WINTER_IDS: readonly string[] = [
  'erh-gis-ice',
  'ndfd-ne-iceaccum',
  'wpc-wssi-ne',
  'nws-btv-winter-hazards',
  'nws-car-min-wind-chill',
];

export const RADAR_MORE_SURFACE_IDS: readonly string[] = [
  'wpc-ne-surface',
  'opc-atlantic-surface',
  'coastwatch-ne-sst',
  'swpc-aurora',
  'nerfc-ice-thickness',
];

const MORE_FORECAST_SET = new Set(RADAR_MORE_FORECAST_IDS);
const PRIMARY_SNOW_SET = new Set(RADAR_PRIMARY_SNOW_IDS);
const MORE_SATELLITE_SET = new Set(RADAR_MORE_SATELLITE_IDS);
const MORE_WINTER_SET = new Set(RADAR_MORE_WINTER_IDS);
const MORE_SURFACE_SET = new Set(RADAR_MORE_SURFACE_IDS);

export const RADAR_HUB_PRODUCT_IDS: ReadonlySet<string> = new Set([
  ...RADAR_MORE_FORECAST_IDS,
  ...RADAR_PRIMARY_SNOW_IDS,
  ...RADAR_MORE_SATELLITE_IDS,
  ...RADAR_MORE_WINTER_IDS,
  ...RADAR_MORE_SURFACE_IDS,
]);

function findCards(bundle: OfficialMapsBundle, ids: readonly string[]): OfficialMapCard[] {
  const byId = new Map(flattenOfficialMapCards(bundle).map((c) => [c.product.id, c] as const));
  const out: OfficialMapCard[] = [];
  for (const id of ids) {
    const card = byId.get(id);
    if (card) out.push(card);
  }
  return out;
}

export function radarMoreForecastCards(bundle: OfficialMapsBundle): OfficialMapCard[] {
  return findCards(bundle, RADAR_MORE_FORECAST_IDS);
}

/** @deprecated use radarMoreForecastCards */
export function radarPrimaryForecastCards(bundle: OfficialMapsBundle): OfficialMapCard[] {
  return radarMoreForecastCards(bundle);
}

export function radarPrimarySnowCards(bundle: OfficialMapsBundle): OfficialMapCard[] {
  return findCards(bundle, RADAR_PRIMARY_SNOW_IDS);
}

export function radarMoreSatelliteCards(bundle: OfficialMapsBundle): OfficialMapCard[] {
  return findCards(bundle, RADAR_MORE_SATELLITE_IDS);
}

export function radarMoreWinterCards(bundle: OfficialMapsBundle): OfficialMapCard[] {
  return findCards(bundle, RADAR_MORE_WINTER_IDS);
}

export function radarMoreSurfaceCards(bundle: OfficialMapsBundle): OfficialMapCard[] {
  return findCards(bundle, RADAR_MORE_SURFACE_IDS);
}

export function isRadarHubCatalogProduct(id: string): boolean {
  return RADAR_HUB_PRODUCT_IDS.has(id);
}

export function radarHubTier(
  id: string,
): 'more-forecast' | 'primary-snow' | 'more-satellite' | 'more-winter' | 'more-surface' | null {
  if (MORE_FORECAST_SET.has(id)) return 'more-forecast';
  if (PRIMARY_SNOW_SET.has(id)) return 'primary-snow';
  if (MORE_SATELLITE_SET.has(id)) return 'more-satellite';
  if (MORE_WINTER_SET.has(id)) return 'more-winter';
  if (MORE_SURFACE_SET.has(id)) return 'more-surface';
  return null;
}