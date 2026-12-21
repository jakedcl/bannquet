import { cookies } from 'next/headers';
import { canonicalPlaceId } from '@/lib/mountain-weather/slugs';
import type { ConditionsTab } from '@/lib/conditions/hub-query';
import {
  DEFAULT_HOME_PLACE_SLUG,
  HOME_PLACE_COOKIE,
  type HomePlaceTab,
} from '@/lib/conditions/home-place-paths';

export { DEFAULT_HOME_PLACE_SLUG, HOME_PLACE_COOKIE } from '@/lib/conditions/home-place-paths';
export type { HomePlaceTab } from '@/lib/conditions/home-place-paths';

const DIRECTORY_TABS = new Set<ConditionsTab>(['stations', 'places', 'webcams', 'radar', 'snow', 'alerts']);

const PLACE_TABS = new Set(['forecast', 'now', 'radar', 'more']);

export function isConditionsDirectoryTab(raw?: string | null): raw is ConditionsTab {
  if (!raw) return false;
  return DIRECTORY_TABS.has(raw as ConditionsTab);
}

export function parseHomePlaceTab(raw?: string | string[] | null): HomePlaceTab {
  const value = Array.isArray(raw) ? raw[0] : raw;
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

export async function persistHomePlaceCookie(slug: string): Promise<void> {
  const jar = await cookies();
  jar.set(HOME_PLACE_COOKIE, slug, {
    path: '/',
    maxAge: 60 * 60 * 24 * 400,
    sameSite: 'lax',
    httpOnly: false,
  });
}

/** True when `/` should render the conditions directory hub instead of a live place. */
export function isConditionsDirectoryRequest(
  params: Record<string, string | string[] | undefined>,
  cookieSlug: string | null,
): boolean {
  const rawTab = Array.isArray(params.tab) ? params.tab[0] : params.tab;
  if (isConditionsDirectoryTab(rawTab)) return true;

  const legacyNow = Array.isArray(params.now) ? params.now[0] : params.now;
  if (legacyNow === 'alerts' || legacyNow === 'radar' || legacyNow === 'snow') return true;

  const placeParam = readHomePlaceParam(params.place);
  const hasPlaceContext = Boolean(placeParam || cookieSlug);

  if (rawTab === 'now' && !hasPlaceContext) return true;
  return false;
}
