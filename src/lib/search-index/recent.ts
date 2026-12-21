const STORAGE_KEY = 'bannquet:search-recent';
const MAX_RECENT = 8;

export type RecentSearchEntry = {
  query: string;
  at: number;
};

function normalizeRecent(query: string): string {
  return query.trim().toLowerCase();
}

/** Collapse partial-prefix typing variants; keep the longer or newer full query. */
export function mergeRecentSearchEntries(existing: RecentSearchEntry[], incoming: string, at = Date.now()): RecentSearchEntry[] {
  const trimmed = incoming.trim();
  if (!trimmed) return existing;
  const normIncoming = normalizeRecent(trimmed);

  const longerExisting = existing.find((row) => {
    const norm = normalizeRecent(row.query);
    return norm.startsWith(normIncoming) && norm.length > normIncoming.length;
  });
  if (longerExisting) return existing;

  const next = existing.filter((row) => {
    const norm = normalizeRecent(row.query);
    if (norm === normIncoming) return false;
    if (normIncoming.startsWith(norm) && normIncoming.length > norm.length) return false;
    return true;
  });

  return [{ query: trimmed, at }, ...next].slice(0, MAX_RECENT);
}

export function readRecentSearches(): RecentSearchEntry[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as RecentSearchEntry[];
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((row) => typeof row.query === 'string' && row.query.trim().length > 0).slice(0, MAX_RECENT);
  } catch {
    return [];
  }
}

export function pushRecentSearch(query: string) {
  if (typeof window === 'undefined') return;
  const next = mergeRecentSearchEntries(readRecentSearches(), query);
  if (next.length === 0 && !query.trim()) return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    /* quota */
  }
}