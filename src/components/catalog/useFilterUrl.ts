'use client';

import { useCallback, useEffect, useMemo, useRef, useState, useTransition } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import {
  FILTER_URL_QUERY_DEBOUNCE_MS,
  buildFilterSearchParams,
  filterHref,
  readLocationQuery,
  replaceFilterLocation,
  shouldAdoptUrlQuery,
  trimmedQueryParam,
  type FilterUrlState,
} from '@/components/catalog/filter-url-build';

export type { FilterUrlState };

type Options = {
  /** Query keys managed by this hook (e.g. q, state, list, where, kind). */
  keys: string[];
  /** Keys never cleared by reset (view tabs, kind=rivers, etc.). */
  preserve?: string[];
  /** Default when a key is absent from the URL. */
  defaults?: Record<string, string>;
};

function readValue(params: URLSearchParams, key: string, defaults: Record<string, string>): string {
  const raw = params.get(key);
  if (raw === null) return defaults[key] ?? (key === 'q' ? '' : 'all');
  return raw;
}

/**
 * Keeps filter chips and search in sync with URL query params.
 * Search types in local state immediately; `q` is written with replaceState after a short
 * debounce so typing does not soft-navigate or refetch the page. Facet changes still use
 * router.replace so server-provided tab/filter props stay aligned.
 */
export function useFilterUrl({ keys, preserve = [], defaults = {} }: Options) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [, startTransition] = useTransition();

  const urlQ = useMemo(() => readValue(searchParams, 'q', defaults), [searchParams, defaults]);
  const [draftQ, setDraftQ] = useState(urlQ);
  const draftQRef = useRef(draftQ);
  const queryDebounceRef = useRef<number | null>(null);
  /** Trimmed `q` last written via replaceState; cleared once searchParams matches or on router nav. */
  const pendingHistoryQRef = useRef<string | null>(null);

  useEffect(() => {
    draftQRef.current = draftQ;
  }, [draftQ]);

  useEffect(() => {
    const pending = pendingHistoryQRef.current;
    if (pending !== null && urlQ === pending) {
      pendingHistoryQRef.current = null;
      return;
    }
    setDraftQ((draft) => (shouldAdoptUrlQuery(draft, urlQ, null) ? urlQ : draft));
  }, [urlQ]);

  const picked = useMemo(() => {
    const next: Record<string, string> = {};
    for (const key of keys) {
      if (key === 'q') continue;
      next[key] = readValue(searchParams, key, defaults);
    }
    return next;
  }, [searchParams, keys, defaults]);

  useEffect(() => {
    const onPopState = () => {
      pendingHistoryQRef.current = null;
      setDraftQ(readLocationQuery());
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  useEffect(
    () => () => {
      if (queryDebounceRef.current) window.clearTimeout(queryDebounceRef.current);
    },
    [],
  );

  const state = useMemo((): FilterUrlState => ({ q: draftQ, picked }), [draftQ, picked]);

  const clearQueryDebounce = useCallback(() => {
    if (queryDebounceRef.current) {
      window.clearTimeout(queryDebounceRef.current);
      queryDebounceRef.current = null;
    }
  }, []);

  const pushQueryToHistory = useCallback(
    (q: string) => {
      const params = buildFilterSearchParams(searchParams, keys, { q, picked }, { q });
      pendingHistoryQRef.current = trimmedQueryParam(q);
      replaceFilterLocation(filterHref(pathname, params));
    },
    [keys, pathname, picked, searchParams],
  );

  const navigateReplace = useCallback(
    (params: URLSearchParams) => {
      pendingHistoryQRef.current = null;
      startTransition(() => router.replace(filterHref(pathname, params), { scroll: false }));
    },
    [pathname, router, startTransition],
  );

  const write = useCallback(
    (next: Partial<FilterUrlState> & { replace?: Record<string, string> }) => {
      const facetChange = Boolean(next.picked || next.replace);
      const qChange = next.q !== undefined;

      if (qChange) setDraftQ(next.q!);

      const working: FilterUrlState = {
        q: qChange ? next.q! : draftQRef.current,
        picked,
      };

      if (facetChange) {
        clearQueryDebounce();
        const params = buildFilterSearchParams(searchParams, keys, working, next);
        navigateReplace(params);
        return;
      }

      if (qChange) {
        clearQueryDebounce();
        queryDebounceRef.current = window.setTimeout((): void => {
          queryDebounceRef.current = null;
          pushQueryToHistory(draftQRef.current);
        }, FILTER_URL_QUERY_DEBOUNCE_MS);
      }
    },
    [clearQueryDebounce, keys, navigateReplace, picked, pushQueryToHistory, searchParams],
  );

  const setQuery = useCallback((q: string) => write({ q }), [write]);

  const setFacet = useCallback(
    (id: string, value: string) => write({ picked: { [id]: value } }),
    [write],
  );

  const reset = useCallback(() => {
    clearQueryDebounce();
    pendingHistoryQRef.current = null;
    setDraftQ('');
    const params = new URLSearchParams();
    for (const key of preserve) {
      const value = searchParams.get(key);
      if (value) params.set(key, value);
    }
    navigateReplace(params);
  }, [clearQueryDebounce, navigateReplace, preserve, searchParams]);

  const hasActive = useMemo(() => {
    if (state.q.trim()) return true;
    return Object.values(state.picked).some((value) => value && value !== 'all');
  }, [state]);

  return { ...state, setQuery, setFacet, reset, hasActive, write };
}