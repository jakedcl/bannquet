'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { sitePageItems, type SiteSearchItem } from '@/lib/site-search';

export type SiteSearchIndexState = 'idle' | 'loading' | 'ready' | 'error';

// One fetch per page load, shared by the inline box and the phone sheet.
let shared: Promise<SiteSearchItem[]> | null = null;

function fetchIndex(): Promise<SiteSearchItem[]> {
  shared ??= fetch('/api/search')
    .then((response) => {
      if (!response.ok) throw new Error('index');
      return response.json() as Promise<{ items: SiteSearchItem[] }>;
    })
    .then((body) => body.items)
    .catch((error) => {
      shared = null;
      throw error;
    });
  return shared;
}

/** Menu pages are searchable at once; the server index (mountains, stations, waters, pins, members) loads on first use. */
export function useSiteSearchIndex() {
  const pages = useMemo(() => sitePageItems(), []);
  const [remote, setRemote] = useState<SiteSearchItem[]>([]);
  const [state, setState] = useState<SiteSearchIndexState>('idle');
  const status = useRef<SiteSearchIndexState>('idle');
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
      (items) => {
        if (!alive.current) return;
        status.current = 'ready';
        setRemote(items);
        setState('ready');
      },
      () => {
        if (!alive.current) return;
        status.current = 'error';
        setState('error');
      },
    );
  }, []);

  const items = useMemo(() => [...pages, ...remote], [pages, remote]);
  return { items, state, load };
}
