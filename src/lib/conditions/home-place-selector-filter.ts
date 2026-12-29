import aliasConfig from '../../../config/mountain-weather/place-aliases.json';
import { MAIN_PLACE_IDS } from '@/lib/mountain-weather/places-browser';
import { normalizeSearchText } from '@/lib/site-search';
import type { PlaceKind } from '@/lib/places-directory';

/** Suggestions and search for the home / place hero picker. Pure: no storage, no I/O. */

export type PickerPlace = {
  id: string;
  name: string;
  kind: PlaceKind;
  /** Two-letter code, lower case. */
  state: string;
  stateName: string;
  sectionTitle: string;
  mountainSlug: string | null;
  /** A town, pass or crag rather than a summit. */
  isBase: boolean;
  lat: number;
  lng: number;
};

export type PickerKindFilter = PlaceKind | 'all';

export type PickerSection<T> = { id: string; title: string; rows: T[] };

/** `via` is the other name that matched, so "tuckerman" explains why it found Mount Washington. */
export type PickerMatch<T> = { row: T; via: string | null };

export const PICKER_RECENT_LIMIT = 3;
export const PICKER_POPULAR_LIMIT = 6;
export const PICKER_NEARBY_LIMIT = 4;
const NEARBY_MAX_MILES = 40;

const PLACE_ALIASES: Record<string, string[] | undefined> = aliasConfig.places;
const REGION_ALIASES: Record<string, string[] | undefined> = aliasConfig.regions;
const POPULAR_RANK = new Map(MAIN_PLACE_IDS.map((id, index) => [id, index]));
const KIND_RANK: Record<PlaceKind, number> = { mountain: 0, freshwater: 1, saltwater: 2 };

/** Words that say what a place is, not which one. "washington mountain" still means Mount Washington. */
const GENERIC_WORDS = new Set([
  'mount', 'mountain', 'mountains', 'peak', 'peaks', 'river', 'creek', 'brook', 'the', 'of',
]);
const ABBREVIATIONS: Record<string, string | undefined> = { mt: 'mount', mtn: 'mountain', mtns: 'mountains', mts: 'mountains' };

/** The id that pins, recents and the popular list use. */
export function pickerPlaceId(row: Pick<PickerPlace, 'id' | 'mountainSlug'>): string {
  return row.mountainSlug ?? row.id;
}

function popularRank(row: PickerPlace): number {
  return POPULAR_RANK.get(pickerPlaceId(row)) ?? MAIN_PLACE_IDS.length;
}

/** Flat-earth miles: plenty for ranking places within a day's drive. */
function milesApart(a: PickerPlace, b: PickerPlace): number {
  const dLat = (a.lat - b.lat) * 69;
  const dLng = (a.lng - b.lng) * 69 * Math.cos((a.lat * Math.PI) / 180);
  return Math.hypot(dLat, dLng);
}

/**
 * What the open picker shows before anyone types: pins, recents, the best-known mountains, then summits near the
 * open one. No place is listed twice, and the open place is left out. A kind chip lists all of that kind by region.
 */
export function suggestPickerPlaces<T extends PickerPlace>(
  places: readonly T[],
  opts: { kind: PickerKindFilter; pinned: readonly string[]; recent: readonly string[]; currentId: string },
): PickerSection<T>[] {
  if (opts.kind !== 'all') {
    const groups = new Map<string, T[]>();
    for (const row of places) {
      if (row.kind !== opts.kind) continue;
      const title = row.sectionTitle || row.stateName;
      const group = groups.get(title);
      if (group) group.push(row);
      else groups.set(title, [row]);
    }
    return [...groups].map(([title, rows]) => ({ id: title, title, rows }));
  }

  const byId = new Map(places.map((row) => [pickerPlaceId(row), row]));
  const used = new Set([opts.currentId]);
  const take = (ids: readonly string[], limit: number): T[] => {
    const rows: T[] = [];
    for (const id of ids) {
      if (rows.length >= limit) break;
      const row = byId.get(id);
      if (!row || used.has(id)) continue;
      used.add(id);
      rows.push(row);
    }
    return rows;
  };

  const sections: PickerSection<T>[] = [
    { id: 'pinned', title: 'Pinned', rows: take(opts.pinned, Infinity) },
    { id: 'recent', title: 'Recent', rows: take(opts.recent, PICKER_RECENT_LIMIT) },
    { id: 'popular', title: 'Popular mountains', rows: take(MAIN_PLACE_IDS, PICKER_POPULAR_LIMIT) },
  ];
  const current = byId.get(opts.currentId);
  if (current) {
    const near = places
      .filter((row) => row.kind === 'mountain' && !row.isBase)
      .map((row) => ({ id: pickerPlaceId(row), miles: milesApart(current, row) }))
      .filter((item) => item.miles <= NEARBY_MAX_MILES)
      .sort((a, b) => a.miles - b.miles)
      .map((item) => item.id);
    sections.push({ id: 'nearby', title: `Near ${current.name}`, rows: take(near, PICKER_NEARBY_LIMIT) });
  }
  return sections.filter((section) => section.rows.length > 0);
}

type Prepared = {
  name: string;
  words: string[];
  /** The name without a leading "Mount". */
  core: string;
  aliases: Array<{ label: string; text: string; words: string[] }>;
  region: string[];
};

const prepared = new WeakMap<PickerPlace, Prepared>();

function prepare(row: PickerPlace): Prepared {
  const known = prepared.get(row);
  if (known) return known;
  const name = normalizeSearchText(row.name);
  const regionNames = REGION_ALIASES[row.sectionTitle] ?? [];
  const labels = [...(PLACE_ALIASES[pickerPlaceId(row)] ?? []), ...regionNames];
  const value: Prepared = {
    name,
    words: name.split(' '),
    core: name.replace(/^mount /, ''),
    aliases: labels.map((label) => {
      const text = normalizeSearchText(label);
      return { label, text, words: text.split(' ') };
    }),
    region: normalizeSearchText(`${row.sectionTitle} ${row.stateName}`).split(' '),
  };
  prepared.set(row, value);
  return value;
}

/** Edit distance where swapping two neighbouring letters counts once. */
function editDistance(a: string, b: string): number {
  const rows = Array.from({ length: a.length + 1 }, (_, i) =>
    Array.from({ length: b.length + 1 }, (_, j) => (i === 0 ? j : j === 0 ? i : 0)),
  );
  for (let i = 1; i <= a.length; i += 1) {
    for (let j = 1; j <= b.length; j += 1) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      rows[i][j] = Math.min(rows[i - 1][j] + 1, rows[i][j - 1] + 1, rows[i - 1][j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        rows[i][j] = Math.min(rows[i][j], rows[i - 2][j - 2] + 1);
      }
    }
  }
  return rows[a.length][b.length];
}

/** A misspelled word, or the misspelled start of one ("washingtn", "kathad"). */
function nearlyStarts(word: string, token: string): boolean {
  if (token.length < 4 || GENERIC_WORDS.has(word)) return false;
  const allowed = token.length >= 8 ? 2 : 1;
  for (let length = token.length - allowed; length <= token.length + allowed; length += 1) {
    if (length > word.length) break;
    if (editDistance(word.slice(0, length), token) <= allowed) return true;
  }
  return false;
}

type TokenHit = { points: number; via: string | null };

/** Lower points are better. Null means the word is nowhere on this row. */
function matchToken(row: PickerPlace, text: Prepared, token: string, loose: boolean): TokenHit | null {
  if (text.words.includes(token)) return { points: 0, via: null };
  if (text.words.some((word) => !GENERIC_WORDS.has(word) && word.startsWith(token))) return { points: 1, via: null };
  if (row.state === token) return { points: 2, via: null };
  const alias = text.aliases.find((item) => item.words.some((word) => !GENERIC_WORDS.has(word) && word.startsWith(token)));
  if (alias) return { points: 3, via: alias.label };
  if (text.region.some((word) => word.startsWith(token))) return { points: 4, via: null };
  // "mo" is more likely Moosilauke than any of the forty names that start with "Mount".
  if (text.words.some((word) => word.startsWith(token))) return { points: 5, via: null };
  if (!loose) return null;
  if (token.length >= 3 && text.name.includes(token)) return { points: 6, via: null };
  if (text.words.some((word) => nearlyStarts(word, token))) return { points: 8, via: null };
  const nearAlias = text.aliases.find((item) => item.words.some((word) => nearlyStarts(word, token)));
  return nearAlias ? { points: 9, via: nearAlias.label } : null;
}

function matchRow(row: PickerPlace, tokens: string[], loose: boolean): TokenHit | null {
  const text = prepare(row);
  const whole = tokens.join(' ');
  if (text.name === whole || text.core === whole) return { points: -20, via: null };

  // Spaces and hyphens are optional: "pokeomoonshine", "whitecap".
  const joined = tokens.join('');
  if (joined.length >= 4 && text.name.replaceAll(' ', '').startsWith(joined)) return { points: -10, via: null };

  // A whole other name: "white mountains" means the region, not Whiteface.
  if (tokens.length > 1) {
    const alias = text.aliases.find((item) => item.text.startsWith(whole));
    if (alias) return { points: -5, via: alias.label };
  }

  const hasSpecificWord = tokens.some((token) => !GENERIC_WORDS.has(token));
  let points = text.core.startsWith(whole) ? -1 : 0;
  let via: string | null = null;
  for (const token of tokens) {
    const hit = matchToken(row, text, token, loose);
    if (hit) {
      points += hit.points;
      via ??= hit.via;
    } else if (hasSpecificWord && GENERIC_WORDS.has(token)) {
      points += 2;
    } else {
      return null;
    }
  }
  return { points, via };
}

/**
 * Best match first. Every specific word has to match the name, another name for it, the region or the state.
 * Ties go to the better-known mountain, then to summits over towns. Misspellings and mid-word matches count only when nothing matches as typed.
 */
export function searchPickerPlaces<T extends PickerPlace>(
  places: readonly T[],
  opts: { query: string; kind: PickerKindFilter },
): PickerMatch<T>[] {
  const normalized = normalizeSearchText(opts.query);
  if (!normalized) return [];
  const tokens = normalized.split(' ').map((word) => ABBREVIATIONS[word] ?? word);
  const pool = opts.kind === 'all' ? places : places.filter((row) => row.kind === opts.kind);

  const run = (loose: boolean) =>
    pool.flatMap((row) => {
      const hit = matchRow(row, tokens, loose);
      return hit ? [{ row, via: hit.via, points: hit.points }] : [];
    });
  let hits = run(false);
  if (hits.length === 0) hits = run(true);

  return hits
    .sort(
      (a, b) =>
        a.points - b.points ||
        popularRank(a.row) - popularRank(b.row) ||
        KIND_RANK[a.row.kind] - KIND_RANK[b.row.kind] ||
        Number(a.row.isBase) - Number(b.row.isBase),
    )
    .map(({ row, via }) => ({ row, via }));
}
