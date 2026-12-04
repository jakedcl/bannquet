'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  mapHubSearchIndexPath,
  type MapHubSearchItem,
  type MapHubSearchSlice,
} from '@/lib/maps/map-hub-search';

export type MapHubSearchIndexState = 'idle' | 'loading' | 'ready' | 'error';

export function useMapHubSearchIndex(slice?: MapHubSearchSlice | null) {
  const [items, setItems] = useState<MapHubSearchItem[]>([]);
  const [indexState, setIndexState] = useState<MapHubSearchIndexState>('idle');
  const loadStatusRef = useRef<MapHubSearchIndexState>('idle');
  const aliveRef = useRef(true);

  useEffect(() => {
    aliveRef.current = true;
    return () => {
      aliveRef.current = false;
    };
  }, []);

  const loadOnFocus = useCallback(() => {
    if (loadStatusRef.current === 'loading' || loadStatusRef.current === 'ready') return;
    loadStatusRef.current = 'loading';
    setIndexState('loading');
    void (async () => {
      try {
        const response = await fetch(mapHubSearchIndexPath(slice));
        if (!response.ok) throw new Error('index');
        const body = (await response.json()) as { items: MapHubSearchItem[] };
        if (!aliveRef.current) return;
        loadStatusRef.current = 'ready';
        setItems(body.items);
        setIndexState('ready');
      } catch {
        if (!aliveRef.current) return;
        loadStatusRef.current = 'error';
        setIndexState('error');
      }
    })();
  }, [slice]);

  return { items, indexState, loadOnFocus };
}
