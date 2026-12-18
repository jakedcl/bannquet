export type FilterUrlState = {
  q: string;
  picked: Record<string, string>;
};

export const FILTER_URL_QUERY_DEBOUNCE_MS = 300;

export function trimmedQueryParam(q: string): string {
  return q.trim();
}

/**
 * Whether searchParams `q` should replace the live draft.
 * Skips adoption when the URL just caught up to our own debounced replaceState write.
 */
export function shouldAdoptUrlQuery(draftQ: string, urlQ: string, pendingHistoryQ: string | null): boolean {
  if (pendingHistoryQ !== null && urlQ === pendingHistoryQ) return false;
  return draftQ !== urlQ;
}

export function buildFilterSearchParams(
  current: URLSearchParams,
  keys: string[],
  state: FilterUrlState,
  patch: Partial<FilterUrlState> & { replace?: Record<string, string> },
): URLSearchParams {
  const params = new URLSearchParams(current.toString());
  const q = patch.q ?? state.q;
  const trimmed = trimmedQueryParam(q);
  if (trimmed) params.set('q', trimmed);
  else params.delete('q');

  const picked = { ...state.picked, ...patch.picked, ...patch.replace };
  for (const key of keys) {
    if (key === 'q') continue;
    const value = picked[key] ?? 'all';
    if (!value || value === 'all') params.delete(key);
    else params.set(key, value);
  }
  return params;
}

export function filterHref(pathname: string, params: URLSearchParams): string {
  const query = params.toString();
  return query ? `${pathname}?${query}` : pathname;
}

export function replaceFilterLocation(href: string) {
  if (typeof window === 'undefined') return;
  window.history.replaceState(window.history.state, '', href);
}

export function readLocationQuery(): string {
  if (typeof window === 'undefined') return '';
  return new URLSearchParams(window.location.search).get('q') ?? '';
}