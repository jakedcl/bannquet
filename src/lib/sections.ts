import { isMountainStateSlug, type MountainStateCode } from '@/lib/mountain-weather/slugs';
import { mountainWeatherPath } from '@/lib/mountain-weather/slugs';
import { MAP_HUB_HREF, MAP_MENU_LINKS } from '@/lib/maps/map-types';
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

/** The `/weather` hub is **Conditions** in the menu and breadcrumbs (mountains and fishing). */
export const WEATHER_SECTION_LABEL = 'Conditions';

/** User-facing label for `/weather/radar` (not the site Map at `/map` or a place Maps tab). */
export const WEATHER_RADAR_LABEL = 'Radar';

/** Header dropdown and menu row for snow and avalanche forecasts (`/weather/snow`, `/weather/snow/avalanche`). */
export const SNOW_AVALANCHE_LABEL = 'Snow & avalanche';

/** Sub-pages under Conditions in the header dropdown and hamburger menu (section home is separate). */
export const MOUNTAINS_INDEX_HREF = '/peaks';
export const MOUNTAINS_INDEX_LABEL = 'Mountains';

/** Curated POI directory (mountains, gauges, coast hubs). */
export const POI_INDEX_HREF = '/places';
export const POI_INDEX_LABEL = 'Points of Interest';

export const CONDITIONS_DROPDOWN_LINKS: NavLink[] = [
  { href: '/weather', label: 'Now' },
  { href: '/weather?tab=places', label: 'Places' },
  { href: '/weather?tab=stations', label: 'Stations' },
  { href: '/weather?tab=webcams', label: 'Webcams' },
];

/** One Sources page for the whole site, with a tab per part of it. */
export const SOURCES_LINK: NavLink = { href: '/sources', label: 'Sources' };

export const COMMUNITY_LINKS: NavLink[] = [
  { href: '/posts', label: 'Posts' },
  { href: '/members', label: 'Members' },
  { href: '/photos', label: 'Photos' },
  { href: '/pins', label: 'Pins' },
  { href: '/routes', label: 'Routes' },
  PEAK_FINDER_LINK,
];

export type TopPillId = 'now' | 'places' | 'stations' | 'webcams' | 'map' | 'community';

export type TopPillLink = NavLink & { id: TopPillId };

/** Desktop header pill bar (six destinations, no dropdowns). */
export const TOP_PILL_NAV: TopPillLink[] = [
  { id: 'now', href: '/weather', label: 'Now' },
  { id: 'places', href: '/weather?tab=places', label: 'Places' },
  { id: 'stations', href: '/weather?tab=stations', label: 'Stations' },
  { id: 'webcams', href: '/weather?tab=webcams', label: 'Webcams' },
  { id: 'map', href: MAP_HUB_HREF, label: 'Map' },
  { id: 'community', href: '/community', label: 'Community' },
];

/** Desktop header main destinations (same six as {@link TOP_PILL_NAV}). */
export const HEADER_NAV_LINKS: NavLink[] = TOP_PILL_NAV.map(({ id, ...link }) => {
  void id;
  return link;
});

/** Site footer: top hubs, Peak Finder, a few community pages, then Sources. */
export const FOOTER_NAV_LINKS: NavLink[] = [
  ...HEADER_NAV_LINKS,
  PEAK_FINDER_LINK,
  { href: '/members', label: 'Members' },
  { href: '/photos', label: 'Photos' },
  SOURCES_LINK,
];

/** Desktop community menu: section home first, then sub-pages. */
export const COMMUNITY_MENU_LINKS: NavLink[] = [
  { href: '/community', label: 'Community' },
  ...COMMUNITY_LINKS,
];

/** Interactive Northeast weather layers at `/map/weather`. */
export const WEATHER_EXPLORE_MAP_LABEL = 'Weather map';

/** State-filter links for the Mountains browse table (`/peaks?state=`). */
export const WEATHER_STATE_LINKS: NavLink[] = REGION_OPTIONS.map((option) => ({
  href: mountainWeatherPath(option.code as MountainStateCode),
  label: option.label,
}));

/** Same rows as the Conditions dropdown (for exports that still import WEATHER_LINKS). */
export const WEATHER_LINKS: NavLink[] = [...CONDITIONS_DROPDOWN_LINKS];

/** Conditions section menu: hub first, then header dropdown links. */
export const WEATHER_MENU_LINKS: NavLink[] = [
  { href: '/weather', label: WEATHER_SECTION_LABEL },
  ...CONDITIONS_DROPDOWN_LINKS,
];

export const UPLOAD_LINKS: NavLink[] = [
  { href: '/upload?kind=post', label: 'Post' },
  { href: '/upload?kind=route', label: 'Route' },
  { href: '/upload?kind=pin', label: 'Pin' },
  { href: '/upload?kind=photo', label: 'Photo' },
];

const COMMUNITY_ROOTS = ['/community', '/posts', '/photos', '/members', '/routes', '/pins', '/peak-finder'];

const COMMUNITY_PAGES: Record<string, string> = {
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

/** @deprecated Fishing routes use {@link WEATHER_MENU_LINKS} under Conditions. */
export const FISHING_MENU_LINKS: NavLink[] = [
  { href: '/weather', label: WEATHER_SECTION_LABEL },
  ...FISHING_LINKS,
];

/** A main row in the menu, with its sub-pages shown as small links under it. */
export type MenuSection = NavLink & { links: NavLink[] };

/** Hamburger accordion chips and header dropdowns: section home first, then its sub-pages. */
export function menuAccordionLinks(section: MenuSection): NavLink[] {
  return [{ href: section.href, label: section.label }, ...section.links];
}

/**
 * The menu: six top rows on mobile (Home is the logo, Sources is in the footer, the signed-in part is
 * `menuAccountLinks`). Map and Community still accordion to their sub-pages.
 */
export const MENU_SECTIONS: MenuSection[] = [
  { href: '/weather', label: 'Now', links: [] },
  { href: '/weather?tab=places', label: 'Places', links: [] },
  { href: '/weather?tab=stations', label: 'Stations', links: [] },
  { href: '/weather?tab=webcams', label: 'Webcams', links: [] },
  { href: MAP_HUB_HREF, label: 'Map', links: MAP_MENU_LINKS.filter((link) => link.href !== MAP_HUB_HREF) },
  { href: '/community', label: 'Community', links: COMMUNITY_LINKS },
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
  id: 'community' | 'upload' | 'weather' | 'settings';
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
  const want = new URLSearchParams(query ?? '');
  const have = new URLSearchParams(search.startsWith('?') ? search.slice(1) : search);
  if (path.startsWith('/user/')) return pathname === path;
  if (path === '/members' && pathname.startsWith('/user/')) return true;
  if (path === '/fishing') return pathname === '/fishing';
  if (path === '/fishing/freshwater') return pathname === path || /^\/fishing\/\d+$/.test(pathname);
  if (path === POI_INDEX_HREF && !query) return pathname === path || /^\/places\/[^/]+$/.test(pathname);
  if (path === MOUNTAINS_INDEX_HREF && !query) return pathname === path || /^\/peaks\/[^/]+$/.test(pathname);
  if (path === '/community' && !query) return pathname === '/community';
  if (path === '/weather') {
    const menuTab = want.get('tab');
    if (menuTab === 'stations' && (pathname === '/weather/stations' || pathname.startsWith('/weather/stations/'))) {
      for (const [key, value] of want) {
        if (key === 'tab') continue;
        if (have.get(key) !== value) return false;
      }
      return true;
    }
    if (menuTab === 'webcams' && (pathname === '/weather/webcams' || pathname.startsWith('/weather/webcams/'))) {
      for (const [key, value] of want) {
        if (key === 'tab') continue;
        if (have.get(key) !== value) return false;
      }
      return true;
    }
    if (menuTab === 'places' && (pathname === POI_INDEX_HREF || pathname.startsWith('/places/') || pathname === MOUNTAINS_INDEX_HREF || pathname.startsWith('/peaks/') || fishingSection(pathname))) {
      for (const [key, value] of want) {
        if (key === 'tab') continue;
        if (have.get(key) !== value) return false;
      }
      return true;
    }
    if (pathname !== '/weather') return false;
    if (!query) {
      const haveTab = have.get('tab') ?? 'now';
      if (haveTab !== 'now') return false;
      const haveNow = have.get('now');
      if (haveNow && haveNow !== 'overview') return false;
      return true;
    }
    const wantTab = want.get('tab') ?? 'now';
    const haveTab = have.get('tab') ?? 'now';
    if (wantTab !== haveTab) return false;
    if (wantTab === 'now' && !want.has('tab')) {
      const wantNow = want.get('now') ?? 'overview';
      const haveNow = have.get('now') ?? 'overview';
      if (wantNow !== haveNow) return false;
    }
    for (const [key, value] of want) {
      if (key === 'tab' || key === 'now') continue;
      if (have.get(key) !== value) return false;
    }
    return true;
  }
  if (!query) {
    const stateTail = path.startsWith('/weather/') ? path.slice('/weather/'.length) : '';
    if (stateTail && !stateTail.includes('/') && isMountainStateSlug(stateTail)) {
      return pathname === path;
    }
    return pathOn(pathname, path);
  }
  if (pathname !== path) return false;
  if ((path === '/weather' || path === MOUNTAINS_INDEX_HREF) && want.has('state')) {
    if (have.get('state') !== want.get('state')) return false;
    if (want.has('region') && have.get('region') !== want.get('region')) return false;
    return true;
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

/** Mountains (`/weather/*`), fishing (`/fishing/*`), and Peak Finder share the Conditions header section. */
export function conditionsSection(pathname: string): boolean {
  return (
    pathOn(pathname, '/weather')
    || pathOn(pathname, '/places')
    || pathOn(pathname, MOUNTAINS_INDEX_HREF)
    || fishingSection(pathname)
  );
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
  const placesHub = '/weather?tab=places';
  const placesMountainsHub = '/weather?tab=places&type=mountains';
  const stationsHub = '/weather?tab=stations';
  const webcamsHub = '/weather?tab=webcams';
  const snowHub = '/weather?tab=now&now=snow';

  if (pathname === MOUNTAINS_INDEX_HREF) {
    return {
      parentHref: '/weather',
      crumbs: [
        { href: '/weather', label: WEATHER_SECTION_LABEL },
        { href: placesMountainsHub, label: MOUNTAINS_INDEX_LABEL },
      ],
    };
  }

  const peak = pathname.match(/^\/peaks\/([^/]+)$/);
  if (peak) {
    return {
      parentHref: placesMountainsHub,
      crumbs: [
        { href: '/weather', label: WEATHER_SECTION_LABEL },
        { href: placesMountainsHub, label: 'Places' },
        named(pathname, 'Peak', leaf),
      ],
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
    || pathname === '/weather/sun-moon'
    || pathname === '/weather/alerts'
  ) {
    const hubHref =
      pathname === '/weather/radar'
        ? '/weather?now=radar'
        : pathname === '/weather/alerts'
          ? '/weather?now=alerts'
          : pathname === '/weather/snow'
            ? snowHub
            : '/weather/sun-moon';
    const label =
      pathname.endsWith('/radar')
      ? WEATHER_RADAR_LABEL
      : pathname.endsWith('/sun-moon')
        ? 'Sun and moon'
        : pathname.endsWith('/alerts')
          ? 'Alerts'
          : SNOW_AVALANCHE_LABEL;
    return {
      parentHref: '/weather',
      crumbs: [
        { href: '/weather', label: WEATHER_SECTION_LABEL },
        { href: hubHref, label },
      ],
    };
  }

  if (/^\/weather\/snow\/avalanche\/[^/]+$/.test(pathname)) {
    return {
      parentHref: snowHub,
      crumbs: [
        { href: '/weather', label: WEATHER_SECTION_LABEL },
        { href: snowHub, label: SNOW_AVALANCHE_LABEL },
        named(pathname, 'Avalanche weather', leaf),
      ],
    };
  }

  if (pathname === '/sources') {
    return { parentHref: '/', crumbs: [{ href: SOURCES_LINK.href, label: SOURCES_LINK.label }] };
  }

  if (pathname === POI_INDEX_HREF) {
    return {
      parentHref: '/weather',
      crumbs: [
        { href: '/weather', label: WEATHER_SECTION_LABEL },
        { href: placesHub, label: 'Places' },
      ],
    };
  }

  const placeSlug = pathname.match(/^\/places\/([^/]+)$/);
  if (placeSlug) {
    const slug = decodeURIComponent(placeSlug[1]);
    return {
      parentHref: placesHub,
      crumbs: [
        { href: '/weather', label: WEATHER_SECTION_LABEL },
        { href: placesHub, label: 'Places' },
        { href: pathname, label: leaf ?? slug },
      ],
    };
  }

  if (/^\/weather\/stations\/[^/]+$/.test(pathname)) {
    return {
      parentHref: stationsHub,
      crumbs: [
        { href: '/weather', label: WEATHER_SECTION_LABEL },
        { href: stationsHub, label: 'Stations' },
        { href: pathname, label: decodeURIComponent(pathname.split('/').pop() ?? 'Station') },
      ],
    };
  }

  if (pathname === '/weather/webcams') {
    return {
      parentHref: '/weather',
      crumbs: [
        { href: '/weather', label: WEATHER_SECTION_LABEL },
        { href: webcamsHub, label: 'Webcams' },
      ],
    };
  }

  if (/^\/weather\/webcams\/[^/]+$/.test(pathname)) {
    return {
      parentHref: webcamsHub,
      crumbs: [
        { href: '/weather', label: WEATHER_SECTION_LABEL },
        { href: webcamsHub, label: 'Webcams' },
        { href: pathname, label: decodeURIComponent(pathname.split('/').pop() ?? 'Webcam') },
      ],
    };
  }

  if (pathname === '/weather/stations') {
    return {
      parentHref: '/weather',
      crumbs: [
        { href: '/weather', label: WEATHER_SECTION_LABEL },
        { href: stationsHub, label: 'Stations' },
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

  if (pathname === '/fishing') {
    return { parentHref: '/weather', crumbs: [{ href: '/weather', label: WEATHER_SECTION_LABEL }] };
  }

  const freshwaterHub = '/weather?tab=places&type=freshwater';
  const saltwaterHub = '/weather?tab=places&type=saltwater';

  if (/^\/fishing\/\d+$/.test(pathname)) {
    return {
      parentHref: freshwaterHub,
      crumbs: [
        { href: '/weather', label: WEATHER_SECTION_LABEL },
        { href: freshwaterHub, label: 'Places' },
        named(pathname, 'Gauge', leaf),
      ],
    };
  }

  if (/^\/fishing\/saltwater\/(?:[^/]+|station\/[^/]+|place\/[^/]+)$/.test(pathname)) {
    return {
      parentHref: saltwaterHub,
      crumbs: [
        { href: '/weather', label: WEATHER_SECTION_LABEL },
        { href: saltwaterHub, label: 'Places' },
        named(pathname, pathname.includes('/station/') ? 'Tide station' : 'Spot', leaf),
      ],
    };
  }

  if (pathOn(pathname, '/fishing')) {
    const current = fishingCurrent(pathname);
    if (!current) {
      return { parentHref: '/weather', crumbs: [{ href: '/weather', label: WEATHER_SECTION_LABEL }] };
    }
    const boardHub =
      pathname.includes('saltwater') ? '/weather?tab=places&type=saltwater' : '/weather?tab=places&type=freshwater';
    return {
      parentHref: '/weather',
      crumbs: [
        { href: '/weather', label: WEATHER_SECTION_LABEL },
        { href: boardHub, label: 'Places' },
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
      parentHref: '/community',
      crumbs: [
        { href: '/community', label: 'Community' },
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
  if (communitySection(pathname, account)) {
    return {
      id: 'community',
      href: '/community',
      label: 'Community',
      links: COMMUNITY_MENU_LINKS,
      landing: false,
    };
  }

  if (conditionsSection(pathname)) {
    return {
      id: 'weather',
      href: '/weather',
      label: WEATHER_SECTION_LABEL,
      links: WEATHER_MENU_LINKS,
      landing: pathname === '/weather',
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
 * already links there). **Map** is a plain header link (pick a map on `/map`);
 * the hamburger menu still lists the four maps. Empty means the section is a
 * plain link.
 */
export function headerDropdownLinks(sectionHref: string): NavLink[] {
  const section = MENU_SECTIONS.find((row) => row.href === sectionHref);
  if (!section || section.links.length === 0) return [];
  return menuAccordionLinks(section).filter((link) => link.href !== section.href);
}

/** Which desktop header pill is active for this page, or null off the six hubs. */
export function headerTopPillId(pathname: string, search: string, account: NavAccount = null): TopPillId | null {
  if (pathname === '/peak-finder' || communitySection(pathname, account)) return 'community';
  if (pathOn(pathname, MAP_HUB_HREF)) return 'map';
  if (pathname === '/weather/webcams' || pathname.startsWith('/weather/webcams/')) return 'webcams';
  if (pathname === '/weather/stations' || pathname.startsWith('/weather/stations/')) return 'stations';
  if (
    pathname === POI_INDEX_HREF
    || pathname.startsWith('/places/')
    || pathname === MOUNTAINS_INDEX_HREF
    || pathname.startsWith('/peaks/')
    || fishingSection(pathname)
  ) {
    return 'places';
  }
  if (pathOn(pathname, '/weather')) {
    if (pathname === '/weather') {
      const tab = new URLSearchParams(search.startsWith('?') ? search.slice(1) : search).get('tab') ?? 'now';
      if (tab === 'places') return 'places';
      if (tab === 'stations') return 'stations';
      if (tab === 'webcams') return 'webcams';
      return 'now';
    }
    return 'now';
  }
  return null;
}

/** The header pill a pathname belongs to, or null (home, sources, sign-in, own profile...). */
export function headerSectionFor(pathname: string, account: NavAccount = null, search = ''): NavLink | null {
  const id = headerTopPillId(pathname, search, account);
  if (!id) return null;
  const pill = TOP_PILL_NAV.find((item) => item.id === id);
  return pill ? { href: pill.href, label: pill.label } : null;
}

/** The dropdown link for the current page: the most specific match, or null on the section page itself. */
export function headerActiveHref(pathname: string, search: string, links: readonly NavLink[]): string | null {
  const on = links.filter((link) => linkOn(pathname, search, link.href));
  on.sort((a, b) => b.href.length - a.href.length);
  return on[0]?.href ?? null;
}
