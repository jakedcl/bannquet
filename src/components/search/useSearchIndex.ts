'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { SearchIndexCard } from '@/lib/search-index/types';

export type SearchIndexState = 'idle' | 'loading' | 'ready' | 'error';

let shared: Promise<SearchIndexCard[]> | null = null;

function fetchIndex(): Promise<SearchIndexCard[]> {
  shared ??= fetch('/api/search')
    .then((response) => {
      if (!response.ok) throw new Error('index');
      return response.json() as Promise<{ items: SearchIndexCard[] }>;
    })
    .then((body) => body.items)
    .catch((error) => {
      shared = null;
      throw error;
    });
  return shared;
}

/** Remote spotlight index — loads once per session when first requested. */
export function useSearchIndex() {
  const [items, setItems] = useState<SearchIndexCard[]>([]);
  const [state, setState] = useState<SearchIndexState>('idle');
  const status = useRef<SearchIndexState>('idle');
  const alive = useRef(true);

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  const load = useCallback(() => {
    if (status.current === 'loading' || status.current === 'ready') return;
    status.current = 'loading';
    setState('loading');
    fetchIndex().then(
      (rows) => {
        if (!alive.current) return;
        status.current = 'ready';
        setItems(rows);
        setState('ready');
      },
      () => {
        if (!alive.current) return;
        status.current = 'error';
        setState('error');
      },
    );
  }, []);

  return useMemo(() => ({ items, state, load }), [items, state, load]);
}