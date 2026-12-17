'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { commandSearchQuickActions, type CommandSearchItem } from '@/lib/command-search';

export type CommandSearchIndexState = 'idle' | 'loading' | 'ready' | 'error';

let shared: Promise<CommandSearchItem[]> | null = null;

function fetchIndex(): Promise<CommandSearchItem[]> {
  shared ??= fetch('/api/search')
    .then((response) => {
      if (!response.ok) throw new Error('index');
      return response.json() as Promise<{ items: CommandSearchItem[] }>;
    })
    .then((body) => body.items)
    .catch((error) => {
      shared = null;
      throw error;
    });
  return shared;
}

/** Remote index loads on first open; quick actions are always local. */
export function useCommandSearchIndex() {
  const quick = useMemo(() => commandSearchQuickActions(), []);
  const [remote, setRemote] = useState<CommandSearchItem[]>([]);
  const [state, setState] = useState<CommandSearchIndexState>('idle');
  const status = useRef<CommandSearchIndexState>('idle');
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

  const items = useMemo(() => {
    const byId = new Map<string, CommandSearchItem>();
    for (const item of remote) byId.set(item.id, item);
    for (const item of quick) {
      if (!byId.has(item.id)) byId.set(item.id, item);
    }
    return [...byId.values()];
  }, [quick, remote]);

  return { items, state, load, quick };
}