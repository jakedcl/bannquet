import { MENU_SECTIONS, PEAK_FINDER_LINK, SOURCES_LINK, WEATHER_SECTION_LABEL } from '@/lib/sections';
import { iconForHref } from '@/lib/icons/page-icons';
import type { IconName } from '@/components/icons/Icon';
import { normalizeSearchText } from '@/lib/site-search';
import type { MapHubSearchGroup } from '@/lib/maps/map-hub-search';

/** Filter pills in the command palette (All is UI-only). */
export const COMMAND_SEARCH_CATEGORIES = [
  'mountains',
  'freshwater',
  'saltwater',
  'stations',
  'cameras',
  'alerts',
  'community',
  'pages',
] as const;

export type CommandSearchCategory = (typeof COMMAND_SEARCH_CATEGORIES)[number];
export type CommandSearchFilter = 'all' | CommandSearchCategory;

export const COMMAND_SEARCH_CATEGORY_LABELS: Record<CommandSearchCategory, string> = {
  mountains: 'Mountains',
  freshwater: 'Freshwater',
  saltwater: 'Saltwater',
  stations: 'Stations',
  cameras: 'Cameras',
  alerts: 'Alerts',
  community: 'Community',
  pages: 'Pages',
};

export type CommandSearchItem = {
  id: string;
  title: string;
  subtitle: string | null;
  category: CommandSearchCategory;
  href: string;
  mapHref: string | null;
  /** NWS severity for alerts. */
  severity?: string | null;
  /** Latest still for webcams when published. */
  imageUrl?: string | null;
};

export function hubGroupToCommandCategory(group: MapHubSearchGroup): CommandSearchCategory | null {
  switch (group) {
    case 'peak':
    case 'weather_place':
      return 'mountains';
    case 'freshwater':
      return 'freshwater';
    case 'saltwater':
      return 'saltwater';
    case 'weather_station':
      return 'stations';
    case 'weather_webcam':
      return 'cameras';
    case 'pin':
    case 'route':
    case 'member':
    case 'backcountry_trails':
    case 'backcountry_land':
    case 'backcountry_sites':
      return 'community';
    default:
      return null;
  }
}

const CATEGORY_RANK: Record<CommandSearchCategory, number> = Object.fromEntries(
  COMMAND_SEARCH_CATEGORIES.map((category, index) => [category, index]),
) as Record<CommandSearchCategory, number>;

type Prepared = { item: CommandSearchItem; title: string; rest: string };

const prepared = new WeakMap<CommandSearchItem, Prepared>();

function prepare(item: CommandSearchItem): Prepared {
  const known = prepared.get(item);
  if (known) return known;
  const row: Prepared = {
    item,
    title: normalizeSearchText(item.title),
    rest: normalizeSearchText(
      `${item.subtitle ?? ''} ${COMMAND_SEARCH_CATEGORY_LABELS[item.category]} ${item.severity ?? ''}`,
    ),
  };
  prepared.set(item, row);
  return row;
}

function wordStart(text: string, token: string): boolean {
  return text.startsWith(token) || text.includes(` ${token}`);
}

function score(row: Prepared, tokens: string[], whole: string): number | null {
  let total = 0;
  for (const token of tokens) {
    if (wordStart(row.title, token)) total += 0;
    else if (row.title.includes(token)) total += 2;
    else if (wordStart(row.rest, token)) total += 4;
    else if (row.rest.includes(token)) total += 5;
    else return null;
  }
  if (row.title === whole) return total - 10;
  return total;
}

export type SearchCommandIndexOptions = {
  filter?: CommandSearchFilter;
  limit?: number;
};

export function searchCommandIndex(
  items: readonly CommandSearchItem[],
  query: string,
  options?: SearchCommandIndexOptions,
): CommandSearchItem[] {
  const limit = options?.limit ?? 40;
  const filter = options?.filter ?? 'all';
  const pool =
    filter === 'all' ? items : items.filter((item) => item.category === filter);

  const whole = normalizeSearchText(query);
  if (!whole) return [];

  const tokens = whole.split(' ');
  const scored: Array<{ item: CommandSearchItem; score: number; len: number }> = [];
  for (const item of pool) {
    const row = prepare(item);
    const value = score(row, tokens, whole);
    if (value == null) continue;
    scored.push({ item, score: value, len: item.title.length });
  }
  scored.sort(
    (a, b) =>
      a.score - b.score ||
      CATEGORY_RANK[a.item.category] - CATEGORY_RANK[b.item.category] ||
      a.len - b.len ||
      a.item.title.localeCompare(b.item.title),
  );
  return scored.slice(0, limit).map((row) => row.item);
}

/** Curated rows when the query is empty — menu pages and common jumps. */
export function commandSearchQuickActions(): CommandSearchItem[] {
  const seen = new Set<string>();
  const items: CommandSearchItem[] = [];
  const add = (item: CommandSearchItem) => {
    if (seen.has(item.href)) return;
    seen.add(item.href);
    items.push(item);
  };

  for (const section of MENU_SECTIONS) {
    add({
      id: `page:${section.href}`,
      title: section.label,
      subtitle: section.label === WEATHER_SECTION_LABEL ? 'Weather and fishing conditions' : null,
      category: 'pages',
      href: section.href,
      mapHref: section.href === '/map' ? '/map' : null,
    });
    for (const link of section.links) {
      add({
        id: `page:${link.href}`,
        title: link.label,
        subtitle: section.label,
        category: 'pages',
        href: link.href,
        mapHref: link.href === '/map' || link.href.startsWith('/map/') ? link.href : null,
      });
    }
  }

  add({
    id: 'page:peak-finder',
    title: PEAK_FINDER_LINK.label,
    subtitle: 'Public peak line-of-sight tool',
    category: 'pages',
    href: PEAK_FINDER_LINK.href,
    mapHref: null,
  });
  add({
    id: 'page:sources',
    title: SOURCES_LINK.label,
    subtitle: 'Data sources and credits',
    category: 'pages',
    href: SOURCES_LINK.href,
    mapHref: null,
  });
  add({
    id: 'page:upload',
    title: 'Upload',
    subtitle: 'Photos, routes, pins and posts',
    category: 'pages',
    href: '/upload',
    mapHref: null,
  });
  add({
    id: 'page:settings',
    title: 'Account settings',
    subtitle: 'Profile and preferences',
    category: 'pages',
    href: '/settings',
    mapHref: null,
  });

  return items;
}

export function commandSearchCategoryIcon(category: CommandSearchCategory): IconName {
  switch (category) {
    case 'mountains':
      return 'mountain';
    case 'freshwater':
      return 'water';
    case 'saltwater':
      return 'tide';
    case 'stations':
      return 'station';
    case 'cameras':
      return 'webcam';
    case 'alerts':
      return 'alert';
    case 'community':
      return 'community';
    case 'pages':
      return 'sources';
    default:
      return 'sources';
  }
}

export function commandSearchItemIcon(item: CommandSearchItem): IconName {
  if (item.category === 'pages') return iconForHref(item.href) ?? commandSearchCategoryIcon('pages');
  return commandSearchCategoryIcon(item.category);
}

/** Primary navigation target. */
export function commandSearchOpenHref(item: CommandSearchItem): string {
  return item.href;
}

/** Map focus link when coordinates exist. */
export function commandSearchMapHref(item: CommandSearchItem): string | null {
  if (item.mapHref) return item.mapHref;
  if (item.category === 'alerts') return '/map?preset=weather';
  return null;
}

export function commandSearchCanShowOnMap(item: CommandSearchItem): boolean {
  return commandSearchMapHref(item) != null;
}