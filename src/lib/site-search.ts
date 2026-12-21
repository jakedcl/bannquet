import { conditionsTabHref } from '@/lib/conditions/hub-paths';
import { COMMUNITY_LINKS, MENU_SECTIONS, SOURCES_LINK, WEATHER_SECTION_LABEL } from '@/lib/sections';

/**
 * Site-wide search: one small index (title, kind, href, place text) that the header search box filters in the
 * browser. The index is built on the server by `site-search-index.ts`; everything here is pure and has no I/O.
 */

export const SITE_SEARCH_KINDS = [
  'mountain',
  'station',
  'webcam',
  'river',
  'saltwater',
  'pin',
  'route',
  'member',
  'page',
] as const;

export type SiteSearchKind = (typeof SITE_SEARCH_KINDS)[number];

/** One result row. Short keys keep the cached index small (it is sent to every searcher). */
export type SiteSearchItem = {
  /** Title. */
  t: string;
  /** Kind. */
  k: SiteSearchKind;
  /** Link on this site. */
  h: string;
  /** Place text: region, state, elevation, author. Searched too. */
  p: string | null;
};

export const SITE_SEARCH_KIND_LABELS: Record<SiteSearchKind, string> = {
  mountain: 'Mountain',
  station: 'Weather station',
  webcam: 'Webcam',
  river: 'River gauge',
  saltwater: 'Saltwater',
  pin: 'Pin',
  route: 'Route',
  member: 'Member',
  page: 'Page',
};

/** The menu section each kind lives in (shown beside the kind). */
export const SITE_SEARCH_KIND_SECTIONS: Record<SiteSearchKind, string> = {
  mountain: WEATHER_SECTION_LABEL,
  station: WEATHER_SECTION_LABEL,
  webcam: WEATHER_SECTION_LABEL,
  river: WEATHER_SECTION_LABEL,
  saltwater: WEATHER_SECTION_LABEL,
  pin: 'Community',
  route: 'Community',
  member: 'Community',
  page: 'Site',
};

export const SITE_SEARCH_CACHE_CONTROL = 'public, max-age=300, s-maxage=3600, stale-while-revalidate=86400';

/** Lower-case, accents removed, punctuation to spaces. "Mt. Marcy" and "mount marcy" both reach "marcy". */
export function normalizeSearchText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/['’]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

export type SiteSearchPageRow = {
  label: string;
  href: string;
  /** Shown in `siteSearchMeta` after “Page ·” (e.g. Conditions, Community, Map). */
  section: string | null;
};

const CONDITIONS_HUB_EXTRAS: SiteSearchPageRow[] = [
  { label: 'Stations', href: '/?tab=stations', section: WEATHER_SECTION_LABEL },
  { label: 'Places', href: conditionsTabHref('places'), section: WEATHER_SECTION_LABEL },
  { label: 'Webcams', href: conditionsTabHref('webcams'), section: WEATHER_SECTION_LABEL },
  { label: 'Alerts', href: conditionsTabHref('alerts'), section: WEATHER_SECTION_LABEL },
  { label: 'Radar', href: conditionsTabHref('radar'), section: WEATHER_SECTION_LABEL },
  { label: 'Snow', href: conditionsTabHref('snow'), section: WEATHER_SECTION_LABEL },
];

function siteSearchSectionForMenuRow(href: string, label: string): string | null {
  if (href === '/map' || label === 'Map') return 'Map';
  if (href === '/community' || label === 'Community') return 'Community';
  if (href === '/' || href.startsWith('/?') || href.startsWith('/weather')) return WEATHER_SECTION_LABEL;
  return null;
}

/** Hamburger hub rows plus jumps that are not menu chips but should stay searchable. */
export function siteSearchNavPages(): SiteSearchPageRow[] {
  const rows: SiteSearchPageRow[] = MENU_SECTIONS.map((section) => ({
    label: section.label,
    href: section.href,
    section: siteSearchSectionForMenuRow(section.href, section.label),
  }));
  for (const link of COMMUNITY_LINKS) {
    rows.push({ label: link.label, href: link.href, section: 'Community' });
  }
  rows.push(...CONDITIONS_HUB_EXTRAS);
  return rows;
}

/** Pages named in the menu (and Sources, which lives in the footer). Built in the browser, not sent from the server. */
export function sitePageItems(): SiteSearchItem[] {
  const seen = new Set<string>();
  const items: SiteSearchItem[] = [];
  const add = (item: SiteSearchItem) => {
    const key = `${item.h}\0${item.t}`;
    if (seen.has(key)) return;
    seen.add(key);
    items.push(item);
  };
  for (const row of siteSearchNavPages()) {
    add({ t: row.label, k: 'page', h: row.href, p: row.section });
  }
  add({ t: SOURCES_LINK.label, k: 'page', h: SOURCES_LINK.href, p: 'Data sources and credits' });
  return items;
}

type Prepared = { item: SiteSearchItem; title: string; rest: string };

const prepared = new WeakMap<SiteSearchItem, Prepared>();

function prepare(item: SiteSearchItem): Prepared {
  const known = prepared.get(item);
  if (known) return known;
  const row: Prepared = {
    item,
    title: normalizeSearchText(item.t),
    rest: normalizeSearchText(`${item.p ?? ''} ${SITE_SEARCH_KIND_LABELS[item.k]} ${SITE_SEARCH_KIND_SECTIONS[item.k]}`),
  };
  prepared.set(item, row);
  return row;
}

const KIND_RANK: Record<SiteSearchKind, number> = Object.fromEntries(
  SITE_SEARCH_KINDS.map((kind, index) => [kind, index]),
) as Record<SiteSearchKind, number>;

function wordStart(text: string, token: string): boolean {
  return text.startsWith(token) || text.includes(` ${token}`);
}

/** Lower is better; null means the row does not match every word of the query. */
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

export function searchSiteIndex(items: readonly SiteSearchItem[], query: string, limit = 12): SiteSearchItem[] {
  const whole = normalizeSearchText(query);
  if (!whole) return [];
  const tokens = whole.split(' ');
  const scored: Array<{ item: SiteSearchItem; score: number; len: number }> = [];
  for (const item of items) {
    const row = prepare(item);
    const value = score(row, tokens, whole);
    if (value == null) continue;
    scored.push({ item, score: value, len: item.t.length });
  }
  scored.sort(
    (a, b) =>
      a.score - b.score ||
      KIND_RANK[a.item.k] - KIND_RANK[b.item.k] ||
      a.len - b.len ||
      a.item.t.localeCompare(b.item.t),
  );
  return scored.slice(0, limit).map((row) => row.item);
}

/** The line under a result title: kind, the menu section, then place text. Repeats are dropped ("Mountain · NY"). */
export function siteSearchMeta(item: SiteSearchItem): string {
  const kind = item.k === 'page' ? 'Page' : SITE_SEARCH_KIND_LABELS[item.k];
  const section = SITE_SEARCH_KIND_SECTIONS[item.k];
  const parts: string[] = [kind];
  const seen = new Set([normalizeSearchText(kind)]);
  const add = (text: string) => {
    const key = normalizeSearchText(text);
    if (!key || seen.has(key)) return;
    seen.add(key);
    parts.push(text);
  };
  // "Mountains" after "Mountain" says nothing new.
  if (item.k !== 'page' && !normalizeSearchText(section).startsWith(normalizeSearchText(kind))) add(section);
  for (const piece of item.p ? item.p.split(' · ') : []) add(piece);
  return parts.join(' · ');
}
