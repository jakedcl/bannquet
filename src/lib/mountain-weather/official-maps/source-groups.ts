import type { OfficialMapCard, OfficialMapsBundle } from '@/lib/mountain-weather/official-maps/types';
import type { MapProductDef } from '@/lib/mountain-weather/official-maps/product-defs';
import { QUESTION_SECTION_ORDER } from '@/lib/mountain-weather/official-maps/product-defs';

export const SNOW_MAPS_SECTION_HEADING = 'Snow';

/** Official map graphics that belong in the combined snow section (multi-source). */
export function isSnowMapsSectionProduct(product: MapProductDef): boolean {
  if (!product.snowHub) return false;
  if (product.id === 'nws-btv-winter-hazards') return false;
  if (product.id === 'nws-car-min-wind-chill') return false;
  if (product.id.endsWith('-ice') || product.id.includes('-ice-')) return false;
  if (product.id === 'erh-gis-ice' || product.id === 'nws-event-total-ice' || product.id === 'wpc-wso-ice') return false;
  return true;
}

/** Stable source key for grouping cards by issuing office. */
export function sourceGroupKey(operator: string, _productId: string): string {
  if (operator.startsWith('NOAA STAR')) return 'noaa-star';
  if (operator === 'National Weather Service') return 'nws-national';
  if (operator === 'NWS Eastern Region') return 'nws-erh';
  if (operator.startsWith('National Digital Forecast Database')) return 'ndfd';
  if (operator === 'National Weather Service Burlington') return 'nws-btv';
  if (operator === 'National Weather Service Caribou') return 'nws-car';
  if (operator === 'Northeast River Forecast Center') return 'nerfc';
  if (operator.includes('Hydrologic Remote Sensing')) return 'nohrsc';
  if (operator === 'Weather Prediction Center') return 'wpc';
  if (operator === 'Climate Prediction Center') return 'cpc';
  if (operator.startsWith('U.S. Drought Monitor')) return 'usdm';
  if (operator === 'Space Weather Prediction Center') return 'swpc';
  return `other:${operator}`;
}

/** Map outlook link `org` (from MAP_OUTLOOK_LINKS) to a source group key. */
export function outlookOrgToSourceKey(org: string): string | null {
  if (org === 'CPC') return 'cpc';
  if (org === 'SPC') return 'spc';
  return null;
}

export const SOURCE_GROUP_HEADINGS: Record<string, string> = {
  'noaa-star': 'NOAA STAR (GOES-19)',
  'nws-national': 'National Weather Service',
  'nws-erh': 'NWS Eastern Region',
  'ndfd': 'National Digital Forecast Database (NWS)',
  'nws-btv': 'National Weather Service Burlington',
  'nws-car': 'National Weather Service Caribou',
  'nerfc': 'Northeast River Forecast Center',
  nohrsc: 'NOAA NOHRSC',
  wpc: 'Weather Prediction Center',
  cpc: 'Climate Prediction Center',
  usdm: 'U.S. Drought Monitor',
  swpc: 'Space Weather Prediction Center',
};

/** Display order for non-snow source groups on the Radar / Maps tab. */
export const SOURCE_GROUP_DISPLAY_ORDER: string[] = [
  'nws-national',
  'nws-erh',
  'ndfd',
  'nws-btv',
  'nws-car',
  'nerfc',
  'nohrsc',
  'wpc',
  'noaa-star',
  'cpc',
  'usdm',
  'swpc',
];

export function flattenOfficialMapCards(bundle: OfficialMapsBundle): OfficialMapCard[] {
  const cards: OfficialMapCard[] = [];
  for (const section of QUESTION_SECTION_ORDER) {
    cards.push(...bundle.mainBySection[section], ...bundle.moreBySection[section]);
  }
  return cards;
}

function sortCards(a: OfficialMapCard, b: OfficialMapCard): number {
  const order = (a.product.mainOrder ?? 999) - (b.product.mainOrder ?? 999);
  if (order !== 0) return order;
  return a.product.title.localeCompare(b.product.title);
}

export type SourceMapGroup = {
  key: string;
  heading: string;
  cards: OfficialMapCard[];
};

export type GroupedOfficialMaps = {
  snow: OfficialMapCard[];
  sources: SourceMapGroup[];
};

export type GroupOfficialMapsOptions = {
  snowOnly?: boolean;
  /** Exclude groups rendered elsewhere (e.g. GOES live tiles in MapsSection). */
  omitSourceKeys?: string[];
};

export function groupOfficialMapsBundle(
  bundle: OfficialMapsBundle,
  options: GroupOfficialMapsOptions = {},
): GroupedOfficialMaps {
  const snow: OfficialMapCard[] = [];
  const byKey = new Map<string, OfficialMapCard[]>();

  for (const card of flattenOfficialMapCards(bundle)) {
    if (isSnowMapsSectionProduct(card.product)) {
      snow.push(card);
      continue;
    }
    if (options.snowOnly) continue;
    const key = sourceGroupKey(card.product.operator, card.product.id);
    if (options.omitSourceKeys?.includes(key)) continue;
    const list = byKey.get(key) ?? [];
    list.push(card);
    byKey.set(key, list);
  }

  snow.sort(sortCards);
  for (const list of byKey.values()) list.sort(sortCards);

  const sources: SourceMapGroup[] = [];
  const seen = new Set<string>();
  for (const key of SOURCE_GROUP_DISPLAY_ORDER) {
    const cards = byKey.get(key);
    if (!cards?.length) continue;
    seen.add(key);
    sources.push({
      key,
      heading: SOURCE_GROUP_HEADINGS[key] ?? key,
      cards,
    });
  }
  for (const [key, cards] of byKey) {
    if (seen.has(key) || !cards.length) continue;
    const heading = key.startsWith('other:') ? key.slice('other:'.length) : (SOURCE_GROUP_HEADINGS[key] ?? key);
    sources.push({ key, heading, cards });
  }

  return { snow, sources };
}

export function bundleHasOfficialCards(bundle: OfficialMapsBundle): boolean {
  return flattenOfficialMapCards(bundle).length > 0;
}