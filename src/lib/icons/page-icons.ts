import type { IconName } from '@/components/icons/Icon';

/**
 * Which icon each page gets in menus, header dropdowns and list rows.
 * Keyed by path (with `?kind=` where one page shows several things).
 * A menu link with no entry here fails `page-icons.test.ts`.
 */
const PAGE_ICONS: Record<string, IconName> = {
  '/': 'home',
  '/explore': 'search',

  '/places': 'mountain',
  '/weather': 'mountain',
  '/weather?tab=places': 'mountain',
  '/?tab=stations': 'station',
  '/?tab=places': 'mountain',
  '/?tab=webcams': 'webcam',
  '/?tab=radar': 'radar',
  '/?tab=alerts': 'alert',
  '/weather?tab=stations': 'station',
  '/weather?tab=webcams': 'webcam',
  '/weather?now=alerts': 'alert',
  '/weather?now=radar': 'radar',
  '/weather?now=snow': 'avalanche',
  '/?tab=alerts&category=avalanche': 'avalanche',
  '/weather/sun-moon': 'sun',
  '/weather/alerts': 'alert',
  '/weather/stations': 'station',
  '/weather/webcams': 'webcam',
  '/weather/stations?kind=cameras': 'webcam',
  '/weather/stations?kind=snow': 'snow',
  '/weather/stations?kind=rivers': 'water',
  '/weather/stations?kind=tides': 'tide',
  '/weather/snow': 'snow',
  '/weather/snow/avalanche': 'avalanche',
  '/weather/radar': 'radar',
  '/peak-finder': 'compass',

  '/fishing': 'fish',
  '/fishing/freshwater': 'freshwater',
  '/fishing/saltwater': 'saltwater',

  '/map': 'map',
  '/map/community': 'pin',
  '/map/weather': 'forecast',
  '/map/fishing': 'fish',
  '/map/backcountry': 'trail',

  '/community': 'campfire',
  '/posts': 'post',
  '/photos': 'photo',
  '/members': 'members',
  '/pins': 'pin',
  '/routes': 'route',
  '/peaks': 'peak',

  '/upload': 'upload',
  '/account': 'settings',
  '/admin': 'admin',
  '/sources': 'sources',
};

/** The icon for a menu link, or null when the page has none. */
export function iconForHref(href: string): IconName | null {
  if (href in PAGE_ICONS) return PAGE_ICONS[href];
  if (href.startsWith('/user/')) return 'profile';
  const path = href.split('?')[0];
  return PAGE_ICONS[path] ?? null;
}