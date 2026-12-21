import { cookies } from 'next/headers';
import { canonicalPlaceId } from '@/lib/mountain-weather/slugs';
import { HOME_PLACE_COOKIE, type HomePlaceTab } from '@/lib/conditions/home-place-paths';

export { DEFAULT_HOME_PLACE_SLUG, HOME_PLACE_COOKIE } from '@/lib/conditions/home-place-paths';
export type { HomePlaceTab };

const DIRECTORY_HUB_TABS = new Set(['stations', 'places', 'webcams', 'radar', 'alerts', 'snow']);

const PLACE_TABS = new Set(['forecast', 'now', 'snow', 'radar', 'more']);

export function isConditionsDirectoryTab(raw?: string | null): boolean {
  if (!raw) return false;
  if (raw === 'snow') return false;
  return DIRECTORY_HUB_TABS.has(raw);
}

export function parseHomePlaceTab(raw?: string | string[] | null): HomePlaceTab {
  const value = Array.isArray(raw) ? raw[0] : raw;
  if (value === 'live' || value === 'measured') return 'now';
  if (value === 'maps') return 'radar';
  if (value && PLACE_TABS.has(value)) return value as HomePlaceTab;
  return 'forecast';
}

export function readHomePlaceParam(raw?: string | string[] | undefined): string | null {
  const value = Array.isArray(raw) ? raw[0] : raw;
  if (!value?.trim()) return null;
  return canonicalPlaceId(value.trim());
}

export async function readHomePlaceCookie(): Promise<string | null> {
  const jar = await cookies();
  const raw = jar.get(HOME_PLACE_COOKIE)?.value;
  if (!raw?.trim()) return null;
  return canonicalPlaceId(raw.trim());
}

/** True when `/` should render the conditions directory hub instead of a live place. */
export function isConditionsDirectoryRequest(
  params: Record<string, string | string[] | undefined>,
  cookieSlug: string | null,
): boolean {
  const rawTab = Array.isArray(params.tab) ? params.tab[0] : params.tab;
  const placeParam = readHomePlaceParam(params.place);

  if (placeParam) {
    if (!rawTab || PLACE_TABS.has(rawTab)) return false;
    if (isConditionsDirectoryTab(rawTab)) return true;
    return false;
  }

  const legacyNow = Array.isArray(params.now) ? params.now[0] : params.now;
  if (legacyNow === 'alerts' || legacyNow === 'radar' || legacyNow === 'snow') return true;

  if (isConditionsDirectoryTab(rawTab)) return true;

  const hasPlaceContext = Boolean(cookieSlug);
  if (rawTab === 'now' && !hasPlaceContext) return true;
  return false;
}
