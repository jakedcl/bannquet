import { readPoiKind, readPoiState } from '@/lib/poi-filter-helpers';
import type { PlaceKind } from '@/lib/places-directory';

export type ConditionsTab = 'now' | 'places' | 'stations' | 'webcams';
export type NowSubTab = 'overview' | 'alerts' | 'radar' | 'snow';

const CONDITIONS_HUB_TITLES: Record<ConditionsTab, string> = {
  now: 'Now',
  places: 'Places',
  stations: 'Stations',
  webcams: 'Webcams',
};

export function conditionsHubTitle(tab: ConditionsTab): string {
  return CONDITIONS_HUB_TITLES[tab];
}

export function parseConditionsTab(raw?: string | string[]): ConditionsTab {
  const value = Array.isArray(raw) ? raw[0] : raw;
  if (value === 'places' || value === 'stations' || value === 'webcams') return value;
  return 'now';
}

export function parseNowSubTab(raw?: string | string[]): NowSubTab {
  const value = Array.isArray(raw) ? raw[0] : raw;
  if (value === 'alerts' || value === 'radar' || value === 'snow') return value;
  return 'overview';
}

/** Public `type=` on the Places tab (`mountains` plural) maps to POI `kind`. */
export function placesTypeToKind(raw?: string | string[]): PlaceKind | 'all' {
  const value = (Array.isArray(raw) ? raw[0] : raw)?.trim().toLowerCase();
  if (value === 'mountains' || value === 'mountain') return 'mountain';
  if (value === 'freshwater') return 'freshwater';
  if (value === 'saltwater') return 'saltwater';
  return 'all';
}

export function placesKindToType(kind: string): 'mountains' | 'freshwater' | 'saltwater' | 'all' {
  if (kind === 'mountain') return 'mountains';
  if (kind === 'freshwater') return 'freshwater';
  if (kind === 'saltwater') return 'saltwater';
  return 'all';
}

export function readPlacesTabKind(typeRaw: string | undefined, kindRaw: string | undefined): PlaceKind | 'all' {
  const fromType = placesTypeToKind(typeRaw);
  if (fromType !== 'all') return fromType;
  return readPoiKind(kindRaw);
}

export { readPoiState };