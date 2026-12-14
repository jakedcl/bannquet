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

/** The `/weather` section is called Mountains in the menu and breadcrumbs (its landing page is the Mountains list). */
export const WEATHER_SECTION_LABEL = 'Mountains';

/** One Sources page for the whole site, with a tab per part of it. */
export const SOURCES_LINK: NavLink = { href: '/sources', label: 'Sources' };

/** Header menu and section home lists (Photos and Routes are tabs under Posts and Pins). */
export const COMMUNITY_MENU_LINK_ITEMS: NavLink[] = [
  { href: '/posts', label: 'Posts' },
  { href: '/chat', label: 'Chat' },
  { href: '/members', label: 'Members' },
  { href: '/pins', label: 'Pins' },
  { href: '/peaks', label: 'Peaks' },
];

/** Every community list page (sitemap and search index). */
export const COMMUNITY_LINKS: NavLink[] = [
  ...COMMUNITY_MENU_LINK_ITEMS.slice(0, 1),
  { href: '/photos', label: 'Photos' },
  ...COMMUNITY_MENU_LINK_ITEMS.slice(1, 3),
  ...COMMUNITY_MENU_LINK_ITEMS.slice(3, 4),
  { href: '/routes', label: 'Routes' },
  ...COMMUNITY_MENU_LINK_ITEMS.slice(4),
];

/** Desktop header main destinations (the menu has the same four rows). */
export const HEADER_NAV_LINKS: NavLink[] = [
  { href: '/weather', label: WEATHER_SECTION_LABEL },
  { href: '/fishing', label: 'Fishing' },
  { href: '/map', label: 'Map' },
  { href: '/community', label: 'Community' },
];

/** Site footer: the four sections, a few community pages, then Sources (moved here from the menu). */
export const FOOTER_NAV_LINKS: NavLink[] = [
  ...HEADER_NAV_LINKS,
  { href: '/peaks', label: 'Peaks' },
  { href: PEAK_FINDER_LINK.href, label: 'Peak Finder' },
  { href: '/chat', label: 'Chat' },
  { href: '/members', label: 'Members' },
  { href: '/photos', label: 'Photos' },
  SOURCES_LINK,
];

/** Desktop community menu: section home first, then sub-pages. */
export const COMMUNITY_MENU_LINKS: NavLink[] = [
  { href: '/community', label: 'Community' },
  ...COMMUNITY_MENU_LINK_ITEMS,
];

/** User-facing label for `/weather/radar` (not the site Map at `/map` or a place Maps tab). */
export const WEATHER_RADAR_LABEL = 'Radar';

/** Interactive Northeast weather layers at `/map/weather`. */
export const WEATHER_EXPLORE_MAP_LABEL = 'Weather map';

export const WEATHER_STATE_LINKS: NavLink[] = REGION_OPTIONS.map((option) => ({
  href: mountainWeatherPath(option.code as MountainStateCode),
  label: option.label,
}));

export const WEATHER_LINKS: NavLink[] = [
  { href: '/weather/places', label: 'Places' },
  { href: '/weather/stations', label: 'Stations' },
  { href: '/weather/stations?kind=cameras', label: 'Webcams' },
  { href: '/weather/forecast', label: 'Forecasts' },
  { href: '/weather/alerts', label: 'Alerts' },
  ...WEATHER_STATE_LINKS,
];

/** Desktop weather menu: dashboard and stations first, then state sub-pages. */
export const WEATHER_MENU_LINKS: NavLink[] = [
  { href: '/weather', label: WEATHER_SECTION_LABEL },
  { href: '/weather/places', label: 'Places' },
  { href: '/weather/stations', label: 'Stations' },
  { href: '/weather/stations?kind=cameras', label: 'Webcams' },
  { href: '/weather/forecast', label: 'Forecasts' },
  { href: '/weather/alerts', label: 'Alerts' },
  ...WEATHER_STATE_LINKS,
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
  { href: '/fishing/freshwater', label: 'Freshwater' },
  { href: '/fishing/saltwater', label: 'Saltwater' },
  { href: '/fishing/guides', label: 'Guides' },
];

/** Desktop fishing menu: section home first, then sub-pages. */
export const FISHING_MENU_LINKS: NavLink[] = [
  { href: '/fishing', label: 'Fishing' },
  ...FISHING_LINKS,
];

/** A main row in the menu, with its sub-pages shown as small links under it. */
export type MenuSection = NavLink & { links: NavLink[] };

/** Hamburger accordion chips and header dropdowns: section home first, then its sub-pages. */
export function menuAccordionLinks(section: MenuSection): NavLink[] {
  return [{ href: section.href, label: section.label }, ...section.links];
}

/**
 * The menu: four sections (Home is the logo, Sources is in the footer, the signed-in part is
 * `menuAccountLinks`). Every page is reachable from here: a main row, or a link under its section.
 */
export const MENU_SECTIONS: MenuSection[] = [
  {
    href: '/weather',
    label: WEATHER_SECTION_LABEL,
    links: [
      { href: '/weather/forecast', label: 'Forecasts' },
      { href: '/weather/alerts', label: 'Alerts' },
      { href: '/weather/snow', label: 'Snow' },
      { href: '/weather/stations', label: 'Stations' },
      { href: '/weather/radar', label: WEATHER_RADAR_LABEL },
      { href: PEAK_FINDER_LINK.href, label: PEAK_FINDER_LINK.label },
    ],
  },
  {
    href: '/fishing',
    label: 'Fishing',
    links: FISHING_LINKS,
  },
  { href: '/map', label: 'Map', links: [] },
  {
    href: '/community',
    label: 'Community',
    links: COMMUNITY_MENU_LINK_ITEMS,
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
    return {
      parentHref: '/community',
      crumbs: communityTrail('/peaks', 'Peaks'),
    };
  }

  const peak = pathname.match(/^\/peaks\/([^/]+)$/);
  if (peak) {
    return {
      parentHref: '/peaks',
      crumbs: communityTrail('/peaks', 'Peaks', named(pathname, 'Peak', leaf)),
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

  if (
    pathname === '/weather/radar'
    || pathname === '/weather/snow'
    || pathname === '/weather/forecast'
    || pathname === '/weather/alerts'
  ) {
    const label =
      pathname.endsWith('/radar')
      ? WEATHER_RADAR_LABEL
      : pathname.endsWith('/forecast')
        ? 'Forecasts'
        : pathname.endsWith('/alerts')
          ? 'Alerts'
          : 'Snow';
    return {
      parentHref: '/weather',
      crumbs: [
        { href: '/weather', label: WEATHER_SECTION_LABEL },
        { href: pathname, label },
      ],
    };
  }

  if (pathOn(pathname, '/weather/snow/avalanche')) {
    const crumbs: Crumb[] = [
      { href: '/weather', label: WEATHER_SECTION_LABEL },
      { href: '/weather/snow', label: 'Snow' },
      { href: '/weather/snow/avalanche', label: 'Avalanche' },
    ];
    if (pathname === '/weather/snow/avalanche') return { parentHref: '/weather/snow', crumbs };
    crumbs.push(named(pathname, 'Forecast point', leaf));
    return { parentHref: '/weather/snow/avalanche', crumbs };
  }

  if (pathname === '/sources') {
    return { parentHref: '/', crumbs: [{ href: SOURCES_LINK.href, label: SOURCES_LINK.label }] };
  }

  if (pathname === '/weather/places') {
    return {
      parentHref: '/weather',
      crumbs: [
        { href: '/weather', label: WEATHER_SECTION_LABEL },
        { href: '/weather/places', label: 'Places' },
      ],
    };
  }

  if (/^\/weather\/stations\/[^/]+$/.test(pathname)) {
    return {
      parentHref: '/weather/stations',
      crumbs: [
        { href: '/weather', label: WEATHER_SECTION_LABEL },
        { href: '/weather/stations', label: 'Stations' },
        { href: pathname, label: decodeURIComponent(pathname.split('/').pop() ?? 'Station') },
      ],
    };
  }

  if (/^\/weather\/webcams\/[^/]+$/.test(pathname)) {
    return {
      parentHref: '/weather/webcams',
      crumbs: [
        { href: '/weather', label: WEATHER_SECTION_LABEL },
        { href: '/weather/stations', label: 'Stations' },
        { href: '/weather/webcams', label: 'Webcams' },
        { href: pathname, label: decodeURIComponent(pathname.split('/').pop() ?? 'Webcam') },
      ],
    };
  }

  if (pathname === '/weather/stations') {
    return {
      parentHref: '/weather',
      crumbs: [
        { href: '/weather', label: WEATHER_SECTION_LABEL },
        { href: '/weather/stations', label: 'Stations' },
      ],
    };
  }

  if (/^\/pins\/[^/]+$/.test(pathname)) {
    return {
      parentHref: '/pins',
      crumbs: communityTrail('/pins', 'Pins', named(pathname, 'Pin', leaf)),
    };
  }

  if (/^\/routes\/[^/]+$/.test(pathname)) {
    return {
      parentHref: '/routes',
      crumbs: communityTrail('/routes', 'Routes', named(pathname, 'Route', leaf)),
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
    return { parentHref: '/', crumbs: [{ href: '/weather', label: WEATHER_SECTION_LABEL }] };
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
            { href: '/weather', label: WEATHER_SECTION_LABEL },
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
            { href: '/weather', label: WEATHER_SECTION_LABEL },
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
            { href: '/weather', label: WEATHER_SECTION_LABEL },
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

  if (/^\/fishing\/saltwater\/(?:[^/]+|station\/[^/]+|place\/[^/]+)$/.test(pathname)) {
    return {
      parentHref: '/fishing/saltwater',
      crumbs: [
        { href: '/fishing', label: 'Fishing' },
        { href: '/fishing/saltwater', label: 'Saltwater' },
        named(pathname, pathname.includes('/station/') ? 'Tide station' : 'Spot', leaf),
      ],
    };
  }

  if (pathname === '/fishing/guides') {
    return {
      parentHref: '/fishing',
      crumbs: [
        { href: '/fishing', label: 'Fishing' },
        { href: '/fishing/guides', label: 'Guides' },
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

  const mapChild = pathname.match(/^\/map\/(community|weather|fishing|backcountry)$/);
  if (mapChild) {
    const labels: Record<string, string> = {
      community: 'Community',
      weather: WEATHER_EXPLORE_MAP_LABEL,
      fishing: 'Fishing',
      backcountry: 'Backcountry',
    };
    const label = labels[mapChild[1]] ?? mapChild[1];
    return {
      parentHref: '/map',
      crumbs: [
        { href: '/map', label: 'Map' },
        { href: pathname, label },
      ],
    };
  }

  if (pathname === '/peak-finder') {
    return {
      parentHref: '/weather',
      crumbs: [
        { href: '/weather', label: WEATHER_SECTION_LABEL },
        { href: PEAK_FINDER_LINK.href, label: PEAK_FINDER_LINK.label },
      ],
    };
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
      label: WEATHER_SECTION_LABEL,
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

/**
 * Pages listed in a header section's dropdown. Same lists as the hamburger
 * accordion (`menuAccordionLinks`), minus the section home (the header label
 * already links there). Maps lists the four maps from the registry. Empty
 * means the section is a plain link.
 */
export function headerDropdownLinks(sectionHref: string): NavLink[] {
  const section = MENU_SECTIONS.find((row) => row.href === sectionHref);
  if (!section) return [];
  return menuAccordionLinks(section).filter((link) => link.href !== sectionHref);
}

/** Map nested pages to the header menu row that should look active. */
function headerMatchPath(pathname: string, search: string): { pathname: string; search: string } {
  if (pathOn(pathname, '/weather/snow/avalanche')) {
    return { pathname: '/weather/snow', search: '' };
  }
  if (
    pathname.startsWith('/weather/webcams')
    || (pathname === '/weather/stations' && new URLSearchParams(search.startsWith('?') ? search.slice(1) : search).get('kind') === 'cameras')
  ) {
    return { pathname: '/weather/stations', search: '' };
  }
  if (pathname === '/photos' || pathname.startsWith('/photos/')) {
    return { pathname: '/posts', search: '' };
  }
  if (pathname === '/routes' || pathname.startsWith('/routes/')) {
    return { pathname: '/pins', search: '' };
  }
  return { pathname, search };
}

/** The header section a pathname belongs to, or null (home, sources, sign-in, own profile...). */
export function headerSectionFor(pathname: string, account: NavAccount = null): NavLink | null {
  return (
    HEADER_NAV_LINKS.find((item) => {
      if (item.href === '/community') return communitySection(pathname, account);
      // Peak Finder lives inside the Mountains section.
      if (item.href === '/weather') return pathOn(pathname, item.href) || pathOn(pathname, PEAK_FINDER_LINK.href);
      return pathOn(pathname, item.href);
    }) ?? null
  );
}

/** The dropdown link for the current page: the most specific match, or null on the section page itself. */
export function headerActiveHref(pathname: string, search: string, links: readonly NavLink[]): string | null {
  const match = headerMatchPath(pathname, search);
  const on = links.filter((link) => linkOn(match.pathname, match.search, link.href));
  on.sort((a, b) => b.href.length - a.href.length);
  return on[0]?.href ?? null;
}
