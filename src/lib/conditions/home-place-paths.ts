export const HOME_PLACE_COOKIE = 'bannquet_home_place';
export const HOME_PLACE_COOKIE_MAX_AGE_SEC = 60 * 60 * 24 * 400;
export const DEFAULT_HOME_PLACE_SLUG = 'mount-washington';

export type HomePlaceTab = 'forecast' | 'now' | 'snow' | 'radar' | 'more';

export function homePlaceHref(slug: string, tab: HomePlaceTab = 'forecast'): string {
  const params = new URLSearchParams();
  params.set('place', slug);
  if (tab !== 'forecast') params.set('tab', tab);
  const q = params.toString();
  return q ? `/?${q}` : '/';
}