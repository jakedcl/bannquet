'use client';

import { useCallback, useMemo, useTransition } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';

export type FilterUrlState = {
  q: string;
  picked: Record<string, string>;
};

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

/** Keeps filter chips and search in sync with URL query params (replace, no scroll). */
export function useFilterUrl({ keys, preserve = [], defaults = {} }: Options) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [, startTransition] = useTransition();

  const state = useMemo((): FilterUrlState => {
    const picked: Record<string, string> = {};
    for (const key of keys) {
      if (key === 'q') continue;
      picked[key] = readValue(searchParams, key, defaults);
    }
    return { q: readValue(searchParams, 'q', defaults), picked };
  }, [searchParams, keys, defaults]);

  const write = useCallback(
    (next: Partial<FilterUrlState> & { replace?: Record<string, string> }) => {
      const params = new URLSearchParams(searchParams.toString());
      const q = next.q ?? state.q;
      if (q.trim()) params.set('q', q.trim());
      else params.delete('q');

      const picked = { ...state.picked, ...next.picked, ...next.replace };
      for (const key of keys) {
        if (key === 'q') continue;
        const value = picked[key] ?? 'all';
        if (!value || value === 'all') params.delete(key);
        else params.set(key, value);
      }

      const href = params.toString() ? `${pathname}?${params.toString()}` : pathname;
      startTransition(() => router.replace(href, { scroll: false }));
    },
    [keys, pathname, router, searchParams, startTransition, state.picked, state.q],
  );

  const setQuery = useCallback((q: string) => write({ q }), [write]);

  const setFacet = useCallback(
    (id: string, value: string) => write({ picked: { [id]: value } }),
    [write],
  );

  const reset = useCallback(() => {
    const params = new URLSearchParams();
    for (const key of preserve) {
      const value = searchParams.get(key);
      if (value) params.set(key, value);
    }
    const href = params.toString() ? `${pathname}?${params.toString()}` : pathname;
    startTransition(() => router.replace(href, { scroll: false }));
  }, [pathname, preserve, router, searchParams, startTransition]);

  const hasActive = useMemo(() => {
    if (state.q.trim()) return true;
    return Object.values(state.picked).some((value) => value && value !== 'all');
  }, [state]);

  return { ...state, setQuery, setFacet, reset, hasActive, write };
}