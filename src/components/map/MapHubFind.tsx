'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { SearchBar } from '@/components/ui/SearchBar';
import { searchMapHubIndex, type MapHubSearchItem } from '@/lib/maps/map-hub-search';
import { useMapHubSearchIndex } from './useMapHubSearchIndex';

export function MapHubFind({
  anchorId = 'map-find',
  layout = 'sidebar',
}: {
  anchorId?: string;
  /** Sidebar layout fits the desktop map column; page layout is for wide hub pages. */
  layout?: 'sidebar' | 'page';
}) {
  const [query, setQuery] = useState('');
  const { items, indexState, loadOnFocus } = useMapHubSearchIndex();
  const inputWrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (typeof window === 'undefined' || window.location.hash !== `#${anchorId}`) return;
    inputWrapRef.current?.querySelector<HTMLInputElement>('input')?.focus();
  }, [anchorId]);

  const groups = useMemo(() => searchMapHubIndex(items, query), [items, query]);
  const showResults = query.trim().length > 0;

  const sectionClass =
    layout === 'sidebar'
      ? 'flex min-w-0 w-full flex-col pb-2'
      : 'mx-auto max-w-3xl scroll-mt-[calc(var(--bar-h)+1rem)] px-4 pb-6';

  const findPlaceholder =
    layout === 'sidebar' ? 'Find peaks & waters…' : 'Find pins, routes, peaks, weather places, members, fishing waters…';

  return (
    <section id={anchorId} className={sectionClass}>
      <div ref={inputWrapRef} className="min-w-0 w-full">
        <SearchBar
          value={query}
          onChange={setQuery}
          onFocus={loadOnFocus}
          placeholder={findPlaceholder}
          label="Find on Bannquet"
        />
      </div>
      {indexState === 'loading' ? (
        <p className="mt-2 text-caption text-ink-2">Loading search index…</p>
      ) : null}
      {indexState === 'error' ? (
        <p className="mt-2 text-caption text-ink-2">Search index did not load. Try again in a minute.</p>
      ) : null}
      {showResults && indexState !== 'idle' && indexState !== 'loading' ? (
        groups.length === 0 ? (
          <p className="mt-3 text-sm text-ink-2">No matches.</p>
        ) : (
          <ul className="mt-4 space-y-4">
            {groups.map((group) => (
              <li key={group.group}>
                <h2 className="text-caption font-bold uppercase tracking-wide text-ink-2">{group.label}</h2>
                <ul className="ui-list mt-1">
                  {group.items.map((item) => (
                    <li key={`${group.group}-${item.id}`}>
                      <MapHubFindRow item={item} />
                    </li>
                  ))}
                </ul>
              </li>
            ))}
          </ul>
        )
      ) : (
        <p className="mt-2 text-caption text-ink-2">Search local pins, routes, peaks, weather places, members, and fishing waters.</p>
      )}
    </section>
  );
}

function MapHubFindRow({ item }: { item: MapHubSearchItem }) {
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
      {item.mapHref ? (
        <Link href={item.mapHref} className="text-sm font-bold text-brown-dark underline whitespace-nowrap">
          Open on map
        </Link>
      ) : null}
    </div>
  );
}