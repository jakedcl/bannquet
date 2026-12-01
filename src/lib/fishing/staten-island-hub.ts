import { SHORE_SPOTS } from '@/lib/fishing/shore-spots';
import {
  placeFromCatalog,
  saltwaterConditionsHref,
  stationQueryParam,
  type SaltwaterPlace,
} from '@/lib/fishing/tide-stations';

/**
 * The five legacy NOAA CO-OPS tide places from the original Staten Island saltwater
 * board (PR #14, commit 408aa2a). Sandy Hook is NJ but kept as the Lower Bay reference.
 */
export const STATEN_ISLAND_AREA_STATION_IDS = [
  '8519436',
  '8519112',
  '8519483',
  '8519726',
  '8531680',
] as const;

export const STATEN_ISLAND_SHORE_SPOTS = SHORE_SPOTS;

export function statenIslandAreaStations(): SaltwaterPlace[] {
  return STATEN_ISLAND_AREA_STATION_IDS.flatMap((id) => {
    const place = placeFromCatalog(id);
    return place ? [place] : [];
  });
}

export function fishingHubHref(place: SaltwaterPlace): string {
  return `/fishing?station=${stationQueryParam(place)}`;
}

export function statenIslandStationBoardHref(place: SaltwaterPlace): string {
  return saltwaterConditionsHref(place, { state: 'ny' });
}

export function statenIslandShoreHref(slug: string): string {
  return `/fishing/saltwater/${slug}`;
}

export function statenIslandCoastalTableHref(): string {
  return '/fishing/saltwater?state=ny';
}