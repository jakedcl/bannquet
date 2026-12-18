import type { MapProductDef } from '@/lib/mountain-weather/official-maps/product-defs';
import type { OfficialMapCard, OfficialMapsBundle } from '@/lib/mountain-weather/official-maps/types';

/** Radar / maps hub: one combined snow section; ice and liquid precip stay with their source. */
const SNOW_SECTION_PRODUCT_IDS = new Set([
  'nws-event-total-snow',
  'erh-gis-snow',
  'ndfd-office-snowamt',
  'ndfd-ne-snowamt',
  'nws-car-storm-northwoods',
  'nws-car-storm-greenville',
  'nws-car-storm-bangor',
  'nerfc-nohrsc-sd',
  'nerfc-nohrsc-swe',
  'nerfc-melt-total',
  'wpc-wssi-ne',
  'wpc-wssi-conus',
  'wpc-wso-snow',
]);

export function isSnowHubSectionProduct(product: MapProductDef): boolean {
  if (SNOW_SECTION_PRODUCT_IDS.has(product.id)) return true;
  return product.id.startsWith('nohrsc-sfav2-');
}

export const SNOW_SECTION_TITLE = 'Snow';

/** Source group headings on /weather/radar (after the snow section). */
export const RADAR_SOURCE_GROUP_ORDER: readonly string[] = [
  'National Weather Service',
  'NWS Eastern Region',
  'National Digital Forecast Database (NWS)',
  'National Weather Service Burlington',
  'National Weather Service Caribou',
  'Northeast River Forecast Center',
  'NOAA National Operational Hydrologic Remote Sensing Center',
  'Weather Prediction Center',
  'NOAA STAR (GOES-19)',
  'Climate Prediction Center',
  'U.S. Drought Monitor (USDA/NOAA/UNL)',
  'Space Weather Prediction Center',
];

export type OfficialMapDisplayGroup = {
  id: string;
  title: string;
  cards: OfficialMapCard[];
};

function sortCards(cards: OfficialMapCard[]): OfficialMapCard[] {
  return [...cards].sort((a, b) => (a.product.mainOrder ?? 999) - (b.product.mainOrder ?? 999));
}

function allCardsFromBundle(bundle: OfficialMapsBundle): OfficialMapCard[] {
  const sections = ['falling', 'coming', 'ground', 'sky', 'long-range'] as const;
  const out: OfficialMapCard[] = [];
  for (const section of sections) {
    out.push(...bundle.mainBySection[section], ...bundle.moreBySection[section]);
  }
  return out;
}

export function officialMapGroupsBySource(bundle: OfficialMapsBundle): OfficialMapDisplayGroup[] {
  const cards = allCardsFromBundle(bundle);
  const snow: OfficialMapCard[] = [];
  const byOperator = new Map<string, OfficialMapCard[]>();

  for (const card of cards) {
    if (isSnowHubSectionProduct(card.product)) {
      snow.push(card);
      continue;
    }
    const key = card.product.operator;
    const bucket = byOperator.get(key);
    if (bucket) bucket.push(card);
    else byOperator.set(key, [card]);
  }

  const groups: OfficialMapDisplayGroup[] = [];
  if (snow.length) {
    groups.push({ id: 'snow', title: SNOW_SECTION_TITLE, cards: sortCards(snow) });
  }

  const orderedOperators = [
    ...RADAR_SOURCE_GROUP_ORDER.filter((op) => byOperator.has(op)),
    ...[...byOperator.keys()]
      .filter((op) => !RADAR_SOURCE_GROUP_ORDER.includes(op))
      .sort((a, b) => a.localeCompare(b)),
  ];

  for (const operator of orderedOperators) {
    const bucket = byOperator.get(operator);
    if (!bucket?.length) continue;
    groups.push({
      id: operator,
      title: operator,
      cards: sortCards(bucket),
    });
  }

  return groups;
}

export function bundleHasOfficialMapCards(bundle: OfficialMapsBundle): boolean {
  return allCardsFromBundle(bundle).length > 0;
}