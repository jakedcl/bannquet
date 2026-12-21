import { normalizeSearchText } from '@/lib/site-search';
import type { SearchIndexCard, SearchIndexFilter } from '@/lib/search-index/types';
import { SEARCH_INDEX_TYPE_ORDER } from '@/lib/search-index/types';

const TYPE_RANK = Object.fromEntries(SEARCH_INDEX_TYPE_ORDER.map((type, index) => [type, index])) as Record<
  SearchIndexCard['type'],
  number
>;

type Prepared = { card: SearchIndexCard; title: string; rest: string };

const prepared = new WeakMap<SearchIndexCard, Prepared>();

function prepare(card: SearchIndexCard): Prepared {
  const known = prepared.get(card);
  if (known) return known;
  const keywords = (card.keywords ?? []).join(' ');
  const row: Prepared = {
    card,
    title: normalizeSearchText(card.title),
    rest: normalizeSearchText(
      `${card.subtitle ?? ''} ${card.badge ?? ''} ${card.domain ?? ''} ${card.state ?? ''} ${keywords}`,
    ),
  };
  prepared.set(card, row);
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

export type SearchIndexOptions = {
  filter?: SearchIndexFilter;
  /** Only cards with coordinates (map pickers). */
  withCoords?: boolean;
  state?: string;
  domain?: SearchIndexCard['domain'];
  limit?: number;
};

export function searchIndexCards(
  items: readonly SearchIndexCard[],
  query: string,
  options?: SearchIndexOptions,
): SearchIndexCard[] {
  const limit = options?.limit ?? 40;
  const filter = options?.filter ?? 'all';
  const stateWant = options?.state?.trim().toUpperCase();
  const domainWant = options?.domain;

  let pool = items;
  if (filter !== 'all') pool = pool.filter((card) => card.type === filter);
  if (options?.withCoords) pool = pool.filter((card) => card.coords != null);
  if (stateWant) pool = pool.filter((card) => card.state?.toUpperCase() === stateWant);
  if (domainWant) pool = pool.filter((card) => card.domain === domainWant);

  const whole = normalizeSearchText(query);
  if (!whole) return pool.slice(0, limit);

  const tokens = whole.split(' ');
  const scored: Array<{ card: SearchIndexCard; score: number; len: number }> = [];
  for (const card of pool) {
    const row = prepare(card);
    const value = score(row, tokens, whole);
    if (value == null) continue;
    scored.push({ card, score: value, len: card.title.length });
  }
  scored.sort(
    (a, b) =>
      a.score - b.score ||
      TYPE_RANK[a.card.type] - TYPE_RANK[b.card.type] ||
      a.len - b.len ||
      a.card.title.localeCompare(b.card.title),
  );
  return scored.slice(0, limit).map((row) => row.card);
}

export function searchIndexCardMapHref(card: SearchIndexCard): string | null {
  if (card.mapHref) return card.mapHref;
  if (card.type === 'alert') return '/map?layers=alerts';
  if (card.coords) {
    const params = new URLSearchParams({
      lat: String(card.coords.lat),
      lng: String(card.coords.lon),
      zoom: '12',
    });
    if (card.id.startsWith('catalog:') || card.id.includes(':')) {
      const selected = card.id.replace(/^catalog:/, '').replace(/^hub:/, '');
      params.set('selected', selected);
    }
    return `/map?${params.toString()}`;
  }
  return null;
}

export function searchIndexCardCanShowOnMap(card: SearchIndexCard): boolean {
  return searchIndexCardMapHref(card) != null;
}