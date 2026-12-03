'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import {
  MAP_HUB_SEARCH_GROUP_LABELS,
  searchMapHubIndex,
  type MapHubSearchGroup,
  type MapHubSearchItem,
} from '@/lib/maps/map-hub-search';
export function MapProfileHubSearch({
  groups,
  filterItem,
  placeholder,
  label,
  onFlyTo,
  emptyStateHint,
}: {
  groups: readonly MapHubSearchGroup[];
  filterItem?: (item: MapHubSearchItem) => boolean;
  placeholder: string;
  label: string;
  emptyStateHint: string;
  onFlyTo?: (item: MapHubSearchItem) => void;
}) {
  const [query, setQuery] = useState('');
  const [items, setItems] = useState<MapHubSearchItem[]>([]);
  const [indexState, setIndexState] = useState<'idle' | 'loading' | 'ready' | 'error'>('idle');

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      setIndexState('loading');
      try {
        const response = await fetch('/api/map/hub-search');
        if (!response.ok) throw new Error('index');
        const body = (await response.json()) as { items: MapHubSearchItem[] };
        if (!cancelled) {
          setItems(body.items);
          setIndexState('ready');
        }
      } catch {
        if (!cancelled) setIndexState('error');
      }
    };
    void load();
    return () => {
      cancelled = true;
    };
  }, []);

  const filteredItems = useMemo(
    () => (filterItem ? items.filter(filterItem) : items),
    [filterItem, items],
  );

  const grouped = useMemo(
    () => searchMapHubIndex(filteredItems, query, 8, { groups }),
    [filteredItems, groups, query],
  );

  const showResults = query.trim().length > 0;

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-2 overflow-hidden">
      <input
        type="search"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder={placeholder}
        aria-label={label}
        className="h-11 min-w-0 w-full !rounded-full !px-4"
      />
      {indexState === 'loading' ? (
        <p className="px-4 text-caption text-ink-2">Loading search index…</p>
      ) : null}
      {indexState === 'error' ? (
        <p className="px-4 text-caption text-ink-2">Search index did not load. Try again in a minute.</p>
      ) : null}
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-2 pb-3">
        {showResults ? (
          grouped.length === 0 ? (
            <p className="px-2 text-caption text-ink-2">No matches.</p>
          ) : (
            <ul className="space-y-3">
              {grouped.map((group) => (
                <li key={group.group}>
                  <h2 className="px-2 text-caption font-bold uppercase tracking-wide text-ink-2">
                    {MAP_HUB_SEARCH_GROUP_LABELS[group.group] ?? group.label}
                  </h2>
                  <ul className="ui-list mt-1">
                    {group.items.map((item) => (
                      <li key={`${group.group}-${item.id}`}>
                        <MapProfileHubSearchRow item={item} onFlyTo={onFlyTo} />
                      </li>
                    ))}
                  </ul>
                </li>
              ))}
            </ul>
          )
        ) : (
          <p className="px-2 text-caption text-ink-2">{emptyStateHint}</p>
        )}
      </div>
    </div>
  );
}

function MapProfileHubSearchRow({
  item,
  onFlyTo,
}: {
  item: MapHubSearchItem;
  onFlyTo?: (item: MapHubSearchItem) => void;
}) {
  const mapAction = item.mapHref ? (
    onFlyTo ? (
      <button
        type="button"
        onClick={() => onFlyTo(item)}
        className="text-sm font-bold text-brown-dark underline whitespace-nowrap"
      >
        Show on map
      </button>
    ) : (
      <Link href={item.mapHref} className="text-sm font-bold text-brown-dark underline whitespace-nowrap">
        Open on map
      </Link>
    )
  ) : null;

  return (
    <div className="flex flex-wrap items-baseline justify-between gap-2 px-3 py-2">
      <div className="min-w-0 flex-1">
        {item.href ? (
          <Link href={item.href} className="font-bold text-ink underline">
            {item.title}
          </Link>
        ) : (
          <span className="font-bold text-ink">{item.title}</span>
        )}
        {item.subtitle ? <span className="ml-2 text-caption text-ink-2">{item.subtitle}</span> : null}
      </div>
      {mapAction}
    </div>
  );
}