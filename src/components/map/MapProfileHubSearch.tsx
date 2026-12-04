'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { SearchBar } from '@/components/ui/SearchBar';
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
  onPicked,
  emptyStateHint,
}: {
  groups: readonly MapHubSearchGroup[];
  filterItem?: (item: MapHubSearchItem) => boolean;
  placeholder: string;
  label: string;
  emptyStateHint: string;
  onFlyTo?: (item: MapHubSearchItem) => void;
  /** Called after a result is picked and the map flies to it (phones use it to lower the search sheet). */
  onPicked?: () => void;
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
      <SearchBar value={query} onChange={setQuery} placeholder={placeholder} label={label} />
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
                        <MapProfileHubSearchRow item={item} onFlyTo={onFlyTo} onPicked={onPicked} />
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

const rowClass =
  'flex min-w-0 flex-1 flex-col px-3 py-2 text-left hover:bg-surface-cream focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand-light';

/** One result. The whole row is the control: it flies the map to the item (no separate "Show on map"). */
function MapProfileHubSearchRow({
  item,
  onFlyTo,
  onPicked,
}: {
  item: MapHubSearchItem;
  onFlyTo?: (item: MapHubSearchItem) => void;
  onPicked?: () => void;
}) {
  const text = (
    <>
      <span className="block truncate font-bold text-ink">{item.title}</span>
      {item.subtitle ? <span className="block truncate text-caption text-ink-2">{item.subtitle}</span> : null}
    </>
  );
  const flies = Boolean(item.mapHref && onFlyTo);

  return (
    <div className="flex items-stretch">
      {flies ? (
        <button
          type="button"
          title={item.subtitle ? `${item.title}, ${item.subtitle}` : item.title}
          onClick={() => {
            onFlyTo?.(item);
            (document.activeElement as HTMLElement | null)?.blur?.();
            onPicked?.();
          }}
          className={rowClass}
        >
          {text}
        </button>
      ) : item.mapHref ? (
        <Link href={item.mapHref} className={rowClass}>
          {text}
        </Link>
      ) : item.href ? (
        <Link href={item.href} className={rowClass}>
          {text}
        </Link>
      ) : (
        <div className="flex min-w-0 flex-1 flex-col px-3 py-2">{text}</div>
      )}
      {flies && item.href ? (
        <Link
          href={item.href}
          aria-label={`Open ${item.title} page`}
          className="flex shrink-0 items-center px-3 text-sm font-bold text-ink-2 hover:bg-surface-cream focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand-light"
        >
          <span aria-hidden>›</span>
        </Link>
      ) : null}
    </div>
  );
}
