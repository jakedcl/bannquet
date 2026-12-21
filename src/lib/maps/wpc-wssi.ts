import regions from '../../../config/mountain-weather/official-map-regions.json';
import { fetchSourceBody } from '@/lib/mountain-weather/fetch-source';

export const WPC_WSSI_MAP_SERVER =
  'https://mapservices.weather.noaa.gov/vector/rest/services/outlooks/wpc_wssi/MapServer';

export const WPC_WSSI_PAGE_URL = 'https://www.wpc.ncep.noaa.gov/wwd/wssi/wssi.php';

/** MapServer feature layer ids for Overall Impact (from service ?f=pjson). */
export const WPC_WSSI_OVERALL_LAYER_ID = {
  day1: 1,
  day2: 2,
  day3: 3,
  'days1-3': 4,
} as const;

export type WpcWssiPeriod = keyof typeof WPC_WSSI_OVERALL_LAYER_ID;

export const WPC_WSSI_PERIOD_OPTIONS: { id: WpcWssiPeriod; label: string }[] = [
  { id: 'day1', label: 'Day 1' },
  { id: 'day2', label: 'Day 2' },
  { id: 'day3', label: 'Day 3' },
  { id: 'days1-3', label: 'Days 1–3' },
];

export const WPC_WSSI_LEGEND_ROWS: { id: string; label: string; color: string }[] = [
  { id: 'winter-weather-area', label: 'Winter weather area', color: '#d2dfe7' },
  { id: 'minor', label: 'Minor', color: '#faf5a3' },
  { id: 'moderate', label: 'Moderate', color: '#f7962f' },
  { id: 'major', label: 'Major', color: '#e61f26' },
  { id: 'extreme', label: 'Extreme', color: '#7853a1' },
];

const NE = regions.wpcWssiNortheast as { south: number; north: number; west: number; east: number };

export const WPC_WSSI_NORTHEAST_BBOX = NE;

/** MapLibre `fill-color` from WPC `impact` property (GeoJSON uses uppercase enums). */
export const WPC_WSSI_FILL_COLOR = [
  'match',
  ['upcase', ['coalesce', ['get', 'impact'], '']],
  'WINTER WEATHER AREA',
  '#d2dfe7',
  'MINOR',
  '#faf5a3',
  'MODERATE',
  '#f7962f',
  'MAJOR',
  '#e61f26',
  'EXTREME',
  '#7853a1',
  '#c8c8c8',
];

function layerQueryUrl(period: WpcWssiPeriod): string {
  const layerId = WPC_WSSI_OVERALL_LAYER_ID[period];
  const { west, south, east, north } = WPC_WSSI_NORTHEAST_BBOX;
  const params = new URLSearchParams({
    where: '1=1',
    geometry: `${west},${south},${east},${north}`,
    geometryType: 'esriGeometryEnvelope',
    inSR: '4326',
    spatialRel: 'esriSpatialRelIntersects',
    outFields: 'impact,product,valid_time,start_time,end_time',
    returnGeometry: 'true',
    outSR: '4326',
    f: 'geojson',
  });
  return `${WPC_WSSI_MAP_SERVER}/${layerId}/query?${params.toString()}`;
}

export async function fetchWpcWssiNortheastGeoJson(period: WpcWssiPeriod): Promise<GeoJSON.FeatureCollection> {
  const url = layerQueryUrl(period);
  const fetched = await fetchSourceBody(url);
  if (!fetched.ok) {
    throw new Error('WPC winter storm impacts did not load.');
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(fetched.text);
  } catch {
    throw new Error('WPC winter storm impacts returned invalid data.');
  }
  if (!parsed || typeof parsed !== 'object' || !('type' in parsed) || (parsed as GeoJSON.FeatureCollection).type !== 'FeatureCollection') {
    throw new Error('WPC winter storm impacts returned unexpected format.');
  }
  return parsed as GeoJSON.FeatureCollection;
}

export function wpcWssiQuietLabel(period: WpcWssiPeriod): string {
  const label = WPC_WSSI_PERIOD_OPTIONS.find((row) => row.id === period)?.label ?? period;
  return `No Northeast winter storm impacts for ${label}.`;
}