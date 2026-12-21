const STORAGE_KEY = 'bannquet:search-recent';
const MAX_RECENT = 8;

export type RecentSearchEntry = {
  query: string;
  at: number;
};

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
  const trimmed = query.trim();
  if (!trimmed || typeof window === 'undefined') return;
  const now = Date.now();
  const next = [{ query: trimmed, at: now }, ...readRecentSearches().filter((row) => row.query !== trimmed)].slice(
    0,
    MAX_RECENT,
  );
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    /* quota */
  }
}