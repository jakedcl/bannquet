import regions from '../../../../config/mountain-weather/official-map-regions.json';
import type { MapProductDef } from '@/lib/mountain-weather/official-maps/product-defs';
import { ERH_WFO_CODES, isErhWfo, type ErhWfo } from '@/lib/mountain-weather/official-maps/wfo';

/** How a product relates to geography (see config/mountain-weather/official-map-regions.json). */
export type ProductCoverage =
  | 'place-wfo'
  | 'ndfd-northeast'
  | 'nerfc'
  | 'goes-ne'
  | 'wpc-ne'
  | 'wfo-btv-vermont'
  | 'maine-car'
  | 'conus';

export type OfficialMapPlaceContext = {
  lat: number;
  lon: number;
  office: string;
  state: string;
};

type Bbox = { south: number; north: number; west: number; east: number };

function inBbox(lat: number, lon: number, box: Bbox): boolean {
  return lat >= box.south && lat <= box.north && lon >= box.west && lon <= box.east;
}

export function placeGeoFlags(ctx: OfficialMapPlaceContext) {
  const state = ctx.state.toLowerCase();
  const ndfd = regions.ndfdNortheast as Bbox;
  const goes = regions.goes19Northeast as Bbox;
  const wpc = regions.wpcWssiNortheast as Bbox;
  return {
    state,
    officeErh: isErhWfo(ctx.office.toUpperCase()),
    inNdfdNortheast: inBbox(ctx.lat, ctx.lon, ndfd),
    inGoesNe: inBbox(ctx.lat, ctx.lon, goes),
    inWpcNe: inBbox(ctx.lat, ctx.lon, wpc),
    inNerfc: (regions.nerfcStates as string[]).includes(state),
    inMaine: state === 'me',
    inVermont: state === 'vt',
  };
}

/** Whether the product should render at all on a place page. */
export function placeProductVisible(product: MapProductDef, ctx: OfficialMapPlaceContext): boolean {
  const geo = placeGeoFlags(ctx);
  if (product.scope === 'maine' && !geo.inMaine) return false;
  if (product.coverage === 'wfo-btv-vermont' && !geo.inVermont) return false;
  return true;
}

/**
 * On place pages: main = nearby/regional for this point; more = CONUS/other regions or outside footprint.
 * Hub layout ignores this (uses product.placement from catalog).
 */
export function placeProductPanel(
  product: MapProductDef,
  ctx: OfficialMapPlaceContext,
): 'main' | 'more' {
  if (!placeProductVisible(product, ctx)) return 'more';
  const geo = placeGeoFlags(ctx);
  switch (product.coverage) {
    case 'conus':
      return 'more';
    case 'place-wfo':
      return geo.officeErh ? 'main' : 'more';
    case 'ndfd-northeast':
      return geo.inNdfdNortheast ? 'main' : 'more';
    case 'nerfc':
      return geo.inNerfc ? 'main' : 'more';
    case 'goes-ne':
      return geo.inGoesNe ? 'main' : 'more';
    case 'wpc-ne':
      return geo.inWpcNe ? 'main' : 'more';
    case 'wfo-btv-vermont':
      return geo.inVermont ? 'main' : 'more';
    case 'maine-car':
      return geo.inMaine ? 'main' : 'more';
    default:
      return 'more';
  }
}

export function defaultOfficeForPlaceContext(ctx: OfficialMapPlaceContext): ErhWfo {
  const up = ctx.office.toUpperCase();
  if (isErhWfo(up)) return up;
  return 'BTV';
}

export const ERH_OFFICES: readonly ErhWfo[] = ERH_WFO_CODES;