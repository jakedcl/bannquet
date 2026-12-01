import {
  getMountainPlace,
  getMountainSection,
  getMountainState,
  isMountainStateSlug,
  resolveMountainStateSlug,
  type MountainStateCode,
} from '@/lib/mountain-weather/places';
import { mountainStateSlug, mountainWeatherPath } from '@/lib/mountain-weather/slugs';
import { REGION_OPTIONS } from '@/lib/regions';

export type NavLink = {
  href: string;
  label: string;
  hidden?: boolean;
};

export function visibleLinks(links: readonly NavLink[]): NavLink[] {
  return links.filter((link) => !link.hidden);
}

export type NavAccount = {
  handle: string | null;
  role: 'member' | 'admin' | 'pending';
} | null;

/** Peak Finder is in beta: every place it is named says so. */
export const PEAK_FINDER_LINK: NavLink = { href: '/peak-finder', label: 'Peak Finder (beta)' };

export const COMMUNITY_LINKS: NavLink[] = [
  { href: '/chat', label: 'Chat' },
  { href: '/peaks', label: 'Peaks' },
  { href: '/posts', label: 'Posts' },
  { href: '/routes', label: 'Routes' },
  { href: '/pins', label: 'Pins' },
  { href: '/photos', label: 'Photos' },
  { href: '/members', label: 'Members' },
];

/** Desktop community menu: section home first, then sub-pages. */
export const COMMUNITY_MENU_LINKS: NavLink[] = [
  { href: '/community', label: 'Community' },
  ...COMMUNITY_LINKS,
];

export const WEATHER_LINKS: NavLink[] = [
  { href: '/weather/extremes', label: 'Extremes' },
  { href: '/weather/stations', label: 'Stations' },
  { href: '/weather/webcams', label: 'Webcams' },
  { href: '/weather/credits', label: 'Credits' },
  { href: '/weather/forecast', label: 'Forecasts' },
  { href: '/weather/alerts', label: 'Alerts' },
  ...REGION_OPTIONS.map((option) => ({
    href: mountainWeatherPath(option.code as MountainStateCode),
    label: option.label,
  })),
];

/** Desktop weather menu: dashboard and live extremes first, then state sub-pages. */
export const WEATHER_MENU_LINKS: NavLink[] = [
  { href: '/weather', label: 'Weather' },
  { href: '/weather/extremes', label: 'Extremes' },
  { href: '/weather/stations', label: 'Stations' },
  { href: '/weather/webcams', label: 'Webcams' },
  { href: '/weather/credits', label: 'Credits' },
  { href: '/weather/forecast', label: 'Forecasts' },
  { href: '/weather/alerts', label: 'Alerts' },
  ...REGION_OPTIONS.map((option) => ({
    href: mountainWeatherPath(option.code as MountainStateCode),
    label: option.label,
  })),
];

export const UPLOAD_LINKS: NavLink[] = [
  { href: '/upload?kind=post', label: 'Post' },
  { href: '/upload?kind=route', label: 'Route' },
  { href: '/upload?kind=pin', label: 'Pin' },
  { href: '/upload?kind=photo', label: 'Photo' },
];

const COMMUNITY_ROOTS = ['/community', '/chat', '/peaks', '/posts', '/photos', '/members', '/routes', '/pins'];

const COMMUNITY_PAGES: Record<string, string> = {
  '/chat': 'Chat',
  '/peaks': 'Peaks',
  '/posts': 'Posts',
  '/photos': 'Photos',
  '/routes': 'Routes',
  '/pins': 'Pins',
  '/members': 'Members',
};

const PROFILE_LISTS: Record<string, string> = {
  posts: 'Posts',
  routes: 'Routes',
  pins: 'Pins',
  photos: 'Photos',
  peaks: 'Peaks',
};

export type Crumb = {
  href: string;
  label: string;
};

export type PageTrail = {
  parentHref: string;
  crumbs: Crumb[] | null;
};

export const FISHING_LINKS: NavLink[] = [
  { href: '/fishing/saltwater', label: 'Saltwater' },
  { href: '/fishing/freshwater', label: 'Freshwater' },
];

/** Desktop fishing menu: section home first, then sub-pages. */
export const FISHING_MENU_LINKS: NavLink[] = [
  { href: '/fishing', label: 'Fishing' },
  ...FISHING_LINKS,
];

/** A main row in the menu, with its sub-pages shown as small links under it. */
export type MenuSection = NavLink & { note?: string; links: NavLink[] };

/**
 * The menu. Every page is reachable from here: a main row, or a link under
 * its section (see the route map board in the design handoff).
 */
export const MENU_SECTIONS: MenuSection[] = [
  { href: '/', label: 'Home', links: [] },
  {
    href: '/weather',
    label: 'Mountain weather',
    note: 'Forecasts, extremes, stations, snow, maps',
    links: [
      { href: '/weather/extremes', label: 'Extremes' },
      { href: '/weather/stations', label: 'Stations' },
      { href: '/weather/webcams', label: 'Webcams' },
      { href: '/weather/credits', label: 'Credits' },
      { href: '/weather/forecast', label: 'Forecasts' },
      { href: '/weather/alerts', label: 'Alerts' },
      { href: '/weather/snow', label: 'Snow' },
      { href: '/weather/snow/avalanche', label: 'Avalanche' },
      { href: '/weather/maps', label: 'Maps' },
      ...REGION_OPTIONS.map((option) => ({
        href: mountainWeatherPath(option.code as MountainStateCode),
        label: option.label,
      })),
    ],
  },
  { href: PEAK_FINDER_LINK.href, label: PEAK_FINDER_LINK.label, links: [] },
  { href: '/map', label: 'Map', links: [] },
  { href: '/peaks', label: 'Peaks', links: [] },
  {
    href: '/fishing',
    label: 'Fishing',
    note: 'Streams, tides, stocking',
    links: [
      { href: '/fishing/freshwater', label: 'Freshwater' },
      { href: '/fishing/saltwater', label: 'Saltwater' },
      { href: '/fishing/stocking', label: 'Stocking' },
    ],
  },
  {
    href: '/community',
    label: 'Community',
    note: 'Photos, posts, chat, pins and routes',
    links: [
      { href: '/photos', label: 'Photos' },
      { href: '/posts', label: 'Posts' },
      { href: '/chat', label: 'Chat' },
      { href: '/members', label: 'Members' },
    ],
  },
];

/** The signed-in part of the menu. */
export function menuAccountLinks(account: NavAccount): Array<NavLink & { note?: string }> {
  if (!account) return [];
  const links: Array<NavLink & { note?: string }> = [];
  if (account.handle) links.push({ href: `/user/${account.handle}`, label: 'Profile', note: 'Your peaks, posts and routes' });
  if (account.role !== 'pending') links.push({ href: '/upload', label: 'Upload', note: 'Post, route, pin or photo' });
  links.push({ href: '/account', label: 'Account', note: 'Edit your profile' });
  if (account.role === 'admin') links.push({ href: '/admin', label: 'Admin', note: 'Invites and new members' });
  return links;
}

export type HomeAction = {
  id: string;
  href: string;
  label: string;
  links: NavLink[];
};

export const HOME_ACTIONS: HomeAction[] = [
  { id: 'weather', href: '/weather', label: 'Mountain Weather', links: WEATHER_LINKS },
  { id: 'map', href: '/map', label: 'Map', links: [] },
  { id: 'fishing', href: '/fishing', label: 'Fishing', links: FISHING_LINKS },
  { id: 'community', href: '/community', label: 'Community', links: COMMUNITY_LINKS },
];

export type SectionMatch = {
  id: 'community' | 'upload' | 'weather' | 'settings' | 'fishing';
  href: string;
  label: string;
  links: NavLink[];
  landing: boolean;
};

export function pathOn(pathname: string, href: string): boolean {
  const path = href.split('?')[0];
  return pathname === path || pathname.startsWith(`${path}/`);
}

export function linkOn(pathname: string, search: string, href: string): boolean {
  const [path, query] = href.split('?');
  if (path.startsWith('/user/')) return pathname === path;
  if (path === '/members' && pathname.startsWith('/user/')) return true;
  if (path === '/fishing') return pathname === '/fishing';
  if (path === '/fishing/freshwater') return pathname === path || /^\/fishing\/\d+$/.test(pathname);
  if (path === '/community' && !query) return pathname === '/community';
  if (path === '/weather' && !query) return pathname === '/weather';
  if (!query) {
    const stateTail = path.startsWith('/weather/') ? path.slice('/weather/'.length) : '';
    if (stateTail && !stateTail.includes('/') && isMountainStateSlug(stateTail)) {
      return pathname === path;
    }
    return pathOn(pathname, path);
  }
  if (pathname !== path) return false;
  const want = new URLSearchParams(query);
  const have = new URLSearchParams(search.startsWith('?') ? search.slice(1) : search);
  if (path === '/weather' && want.has('state')) {
    return have.get('state') === want.get('state');
  }
  for (const [key, value] of want) {
    if (have.get(key) !== value) return false;
  }
  return true;
}

export function ownProfile(pathname: string, account: NavAccount): boolean {
  if (!account?.handle) return false;
  const base = `/user/${account.handle}`;
  return pathname === base || pathname.startsWith(`${base}/`);
}

export function communitySection(pathname: string, account: NavAccount = null): boolean {
  if (COMMUNITY_ROOTS.some((href) => pathOn(pathname, href))) return true;
  if (!pathname.startsWith('/user/')) return false;
  return !ownProfile(pathname, account);
}

export function fishingSection(pathname: string): boolean {
  return pathOn(pathname, '/fishing');
}

function fishingCurrent(pathname: string): string | null {
  const links = [...FISHING_LINKS].sort((a, b) => b.href.length - a.href.length);
  return links.find((link) => pathOn(pathname, link.href))?.label ?? null;
}

export function settingsLinks(account: NavAccount): NavLink[] {
  const links: NavLink[] = [];
  if (account?.handle) links.push({ href: `/user/${account.handle}`, label: 'Profile' });
  links.push({ href: '/account', label: 'Account', hidden: true });
  if (account?.role === 'admin') links.push({ href: '/admin', label: 'Admin' });
  return links;
}

export function settingsHref(account: NavAccount): string {
  if (account?.handle) return `/user/${account.handle}`;
  return '/account';
}

export function settingsSection(pathname: string, account: NavAccount): boolean {
  if (!account) return false;
  if (pathOn(pathname, '/settings') || pathOn(pathname, '/account') || pathOn(pathname, '/admin')) return true;
  return ownProfile(pathname, account);
}

function named(href: string, label: string, leaf: string | null | undefined): Crumb {
  return { href, label: leaf?.trim() || label };
}

function communityTrail(href: string, label: string, leaf?: Crumb | null): Crumb[] {
  const crumbs: Crumb[] = [
    { href: '/community', label: 'Community' },
    { href, label },
  ];
  if (leaf) crumbs.push(leaf);
  return crumbs;
}

export function pageTrail(pathname: string, search: string, account: NavAccount, leaf?: string | null): PageTrail {
  if (pathname === '/peaks') {
    return { parentHref: '/', crumbs: [{ href: '/peaks', label: 'Peaks' }] };
  }

  const peak = pathname.match(/^\/peaks\/([^/]+)$/);
  if (peak) {
    return {
      parentHref: '/peaks',
      crumbs: [{ href: '/peaks', label: 'Peaks' }, named(pathname, 'Peak', leaf)],
    };
  }

  const member = pathname.match(/^\/user\/([^/]+)(?:\/([^/]+))?$/);
  if (member) {
    const handle = decodeURIComponent(member[1]);
    const profileHref = `/user/${handle}`;
    const crumbs: Crumb[] = [
      { href: '/community', label: 'Community' },
      { href: '/members', label: 'Members' },
      { href: profileHref, label: handle },
    ];
    const section = member[2] ? PROFILE_LISTS[member[2]] : null;
    if (!section) return { parentHref: '/community', crumbs };
    crumbs.push({ href: pathname, label: section });
    return { parentHref: profileHref, crumbs };
  }

  if (/^\/posts\/[^/]+$/.test(pathname)) {
    return {
      parentHref: '/posts',
      crumbs: communityTrail('/posts', 'Posts', named(pathname, 'Post', leaf)),
    };
  }

  if (pathname === '/weather/maps' || pathname === '/weather/snow' || pathname === '/weather/forecast' || pathname === '/weather/alerts') {
    const label = pathname.endsWith('/maps') ? 'Maps' : pathname.endsWith('/forecast') ? 'Forecasts' : pathname.endsWith('/alerts') ? 'Alerts' : 'Snow';
    return {
      parentHref: '/weather',
      crumbs: [
        { href: '/weather', label: 'Mountain Weather' },
        { href: pathname, label },
      ],
    };
  }

  if (pathOn(pathname, '/weather/snow/avalanche')) {
    const crumbs: Crumb[] = [
      { href: '/weather', label: 'Mountain Weather' },
      { href: '/weather/snow', label: 'Snow' },
      { href: '/weather/snow/avalanche', label: 'Avalanche' },
    ];
    if (pathname === '/weather/snow/avalanche') return { parentHref: '/weather/snow', crumbs };
    crumbs.push(named(pathname, 'Forecast point', leaf));
    return { parentHref: '/weather/snow/avalanche', crumbs };
  }

  if (pathname === '/weather/sources') {
    return {
      parentHref: '/weather',
      crumbs: [
        { href: '/weather', label: 'Mountain Weather' },
        { href: '/weather/sources', label: 'Sources' },
      ],
    };
  }

  if (pathname === '/weather/credits') {
    return {
      parentHref: '/weather',
      crumbs: [
        { href: '/weather', label: 'Mountain Weather' },
        { href: '/weather/credits', label: 'Credits' },
      ],
    };
  }

  if (/^\/weather\/stations\/[^/]+$/.test(pathname)) {
    return {
      parentHref: '/weather/stations',
      crumbs: [
        { href: '/weather', label: 'Mountain Weather' },
        { href: '/weather/stations', label: 'Stations' },
        { href: pathname, label: decodeURIComponent(pathname.split('/').pop() ?? 'Station') },
      ],
    };
  }

  if (/^\/weather\/webcams\/[^/]+$/.test(pathname)) {
    return {
      parentHref: '/weather/webcams',
      crumbs: [
        { href: '/weather', label: 'Mountain Weather' },
        { href: '/weather/webcams', label: 'Webcams' },
        { href: pathname, label: decodeURIComponent(pathname.split('/').pop() ?? 'Webcam') },
      ],
    };
  }

  if (pathname === '/weather/webcams') {
    return {
      parentHref: '/weather',
      crumbs: [
        { href: '/weather', label: 'Mountain Weather' },
        { href: '/weather/webcams', label: 'Webcams' },
      ],
    };
  }

  if (pathname === '/weather/extremes' || pathname === '/weather/stations') {
    const label = pathname.endsWith('/extremes') ? 'Extremes' : 'Stations';
    return {
      parentHref: '/weather',
      crumbs: [
        { href: '/weather', label: 'Mountain Weather' },
        { href: pathname, label },
      ],
    };
  }

  if (/^\/pins\/[^/]+$/.test(pathname)) {
    return {
      parentHref: '/community',
      crumbs: [
        { href: '/community', label: 'Community' },
        named(pathname, 'Pin', leaf),
      ],
    };
  }

  if (/^\/routes\/[^/]+$/.test(pathname)) {
    return {
      parentHref: '/community',
      crumbs: [
        { href: '/community', label: 'Community' },
        named(pathname, 'Route', leaf),
      ],
    };
  }

  if (/^\/photos\/[^/]+$/.test(pathname)) {
    return {
      parentHref: '/photos',
      crumbs: communityTrail('/photos', 'Photos', named(pathname, 'Photo', leaf)),
    };
  }

  if (pathname === '/upload') {
    const kind = new URLSearchParams(search).get('kind');
    const current = UPLOAD_LINKS.find((link) => link.href === `/upload?kind=${kind}`);
    if (!current) return { parentHref: '/', crumbs: [{ href: '/upload', label: 'Upload' }] };
    return {
      parentHref: '/upload',
      crumbs: [
        { href: '/upload', label: 'Upload' },
        { href: current.href, label: current.label },
      ],
    };
  }

  if (pathOn(pathname, '/account')) {
    const profile = account?.handle ? `/user/${account.handle}` : null;
    if (!profile) return { parentHref: '/', crumbs: null };
    return {
      parentHref: profile,
      crumbs: [
        { href: profile, label: 'Profile' },
        { href: '/account', label: 'Account' },
      ],
    };
  }

  if (pathOn(pathname, '/admin')) {
    const profile = account?.handle ? `/user/${account.handle}` : null;
    if (!profile) return { parentHref: '/', crumbs: null };
    return {
      parentHref: profile,
      crumbs: [
        { href: profile, label: 'Profile' },
        { href: '/admin', label: 'Admin' },
      ],
    };
  }

  if (pathname === '/community') {
    return { parentHref: '/', crumbs: [{ href: '/community', label: 'Community' }] };
  }

  if (COMMUNITY_PAGES[pathname]) {
    return {
      parentHref: '/community',
      crumbs: communityTrail(pathname, COMMUNITY_PAGES[pathname]),
    };
  }

  if (pathname === '/weather') {
    return { parentHref: '/', crumbs: [{ href: '/weather', label: 'Mountain Weather' }] };
  }

  const mountainPlace = pathname.match(/^\/weather\/([^/]+)\/([^/]+)\/([^/]+)$/);
  if (mountainPlace) {
    const [, stateSegment, sectionId, placeId] = mountainPlace;
    const stateCode = resolveMountainStateSlug(stateSegment);
    if (stateCode) {
      const state = getMountainState(stateCode);
      const section = getMountainSection(stateCode, sectionId);
      const place = getMountainPlace(stateCode, sectionId, placeId);
      if (state && section && place) {
        const stateSlug = mountainStateSlug(stateCode);
        return {
          parentHref: `/weather/${stateSlug}/${sectionId}`,
          crumbs: [
            { href: '/weather', label: 'Mountain Weather' },
            { href: `/weather/${stateSlug}`, label: state.name },
            { href: `/weather/${stateSlug}/${sectionId}`, label: section.title },
            { href: pathname, label: leaf ?? place.name },
          ],
        };
      }
    }
  }

  const mountainSection = pathname.match(/^\/weather\/([^/]+)\/([^/]+)$/);
  if (mountainSection) {
    const [, stateSegment, sectionId] = mountainSection;
    const stateCode = resolveMountainStateSlug(stateSegment);
    if (stateCode) {
      const state = getMountainState(stateCode);
      const section = getMountainSection(stateCode, sectionId);
      if (state && section) {
        const stateSlug = mountainStateSlug(stateCode);
        return {
          parentHref: `/weather/${stateSlug}`,
          crumbs: [
            { href: '/weather', label: 'Mountain Weather' },
            { href: `/weather/${stateSlug}`, label: state.name },
            { href: pathname, label: section.title },
          ],
        };
      }
    }
  }

  const mountainState = pathname.match(/^\/weather\/([^/]+)$/);
  if (mountainState) {
    const stateCode = resolveMountainStateSlug(mountainState[1]);
    if (stateCode) {
      const state = getMountainState(stateCode);
      if (state) {
        return {
          parentHref: '/weather',
          crumbs: [
            { href: '/weather', label: 'Mountain Weather' },
            { href: pathname, label: state.name },
          ],
        };
      }
    }
  }

  if (pathname === '/fishing') {
    return { parentHref: '/', crumbs: [{ href: '/fishing', label: 'Fishing' }] };
  }

  if (/^\/fishing\/\d+$/.test(pathname)) {
    return {
      parentHref: '/fishing/freshwater',
      crumbs: [
        { href: '/fishing', label: 'Fishing' },
        { href: '/fishing/freshwater', label: 'Freshwater' },
        named(pathname, 'Gauge', leaf),
      ],
    };
  }

  if (/^\/fishing\/saltwater\/[^/]+$/.test(pathname)) {
    return {
      parentHref: '/fishing/saltwater',
      crumbs: [
        { href: '/fishing', label: 'Fishing' },
        { href: '/fishing/saltwater', label: 'Saltwater' },
        named(pathname, 'Spot', leaf),
      ],
    };
  }

  if (pathname === '/fishing/stocking' || pathname === '/fishing/guides') {
    const label = pathname === '/fishing/stocking' ? 'Stocking' : 'Guides';
    return {
      parentHref: '/fishing',
      crumbs: [
        { href: '/fishing', label: 'Fishing' },
        { href: pathname, label },
      ],
    };
  }

  if (pathOn(pathname, '/fishing')) {
    const current = fishingCurrent(pathname);
    if (!current) return { parentHref: '/fishing', crumbs: [{ href: '/fishing', label: 'Fishing' }] };
    return {
      parentHref: '/fishing',
      crumbs: [
        { href: '/fishing', label: 'Fishing' },
        { href: pathname, label: current },
      ],
    };
  }

  if (pathname === '/map') {
    return { parentHref: '/', crumbs: [{ href: '/map', label: 'Map' }] };
  }

  if (pathname === '/peak-finder') {
    return { parentHref: '/', crumbs: [{ href: PEAK_FINDER_LINK.href, label: PEAK_FINDER_LINK.label }] };
  }

  const segment = decodeURIComponent(pathname.split('/').filter(Boolean).at(-1) ?? '');
  if (!segment) return { parentHref: '/', crumbs: null };
  const label = segment.replace(/[-_]/g, ' ');
  return { parentHref: '/', crumbs: [{ href: pathname, label }] };
}

export function matchSection(pathname: string, search: string, account: NavAccount): SectionMatch | null {
  if (fishingSection(pathname)) {
    return {
      id: 'fishing',
      href: '/fishing',
      label: 'Fishing',
      links: FISHING_MENU_LINKS,
      landing: false,
    };
  }

  if (communitySection(pathname, account)) {
    return {
      id: 'community',
      href: '/community',
      label: 'Community',
      links: COMMUNITY_MENU_LINKS,
      landing: false,
    };
  }

  if (pathOn(pathname, '/weather')) {
    return {
      id: 'weather',
      href: '/weather',
      label: 'Weather',
      links: WEATHER_MENU_LINKS,
      landing: false,
    };
  }

  if (pathOn(pathname, '/upload')) {
    const current = UPLOAD_LINKS.find((link) => linkOn(pathname, search, link.href))?.label ?? null;
    return {
      id: 'upload',
      href: '/upload',
      label: 'Upload',
      links: UPLOAD_LINKS,
      landing: !current,
    };
  }

  return null;
}
