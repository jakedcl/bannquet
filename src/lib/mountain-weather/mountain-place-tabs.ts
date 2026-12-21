import { placeShowsSnowTab } from '@/lib/mountain-weather/place-snow-tab';

export const MOUNTAIN_PLACE_TABS = [
  { id: 'forecast', label: 'Forecast', icon: 'forecast' },
  { id: 'now', label: 'Now', icon: 'thermometer' },
  { id: 'snow', label: 'Snow', icon: 'snow' },
  { id: 'radar', label: 'Radar', icon: 'radar' },
  { id: 'more', label: 'More', icon: 'more' },
] as const;

export type MountainPlaceTabId = (typeof MOUNTAIN_PLACE_TABS)[number]['id'];

export function mountainPlaceTabsFor(placeId: string) {
  return MOUNTAIN_PLACE_TABS.filter((tab) => {
    if (tab.id === 'more') return false;
    if (tab.id === 'snow' && !placeShowsSnowTab(placeId)) return false;
    return true;
  });
}

export function mountainPlaceTabOf(
  value: string | string[] | undefined,
  placeId: string,
): MountainPlaceTabId {
  const raw = Array.isArray(value) ? value[0] : value;
  if (raw === 'live' || raw === 'measured') return 'now';
  if (raw === 'maps') return 'radar';
  if (raw === 'more') return 'forecast';
  const allowed = new Set(mountainPlaceTabsFor(placeId).map((tab) => tab.id));
  if (raw === 'snow' && allowed.has('snow')) return 'snow';
  const hit = MOUNTAIN_PLACE_TABS.find((tab) => tab.id === raw);
  if (hit && allowed.has(hit.id)) return hit.id;
  return 'forecast';
}

/** Hash to scroll to when legacy tab URLs open the unified main page. */
export function mountainPlaceLegacyHash(tab: MountainPlaceTabId): string | null {
  if (tab === 'now') return '#live';
  if (tab === 'snow') return '#snow';
  if (tab === 'radar') return '#radar';
  return null;
}