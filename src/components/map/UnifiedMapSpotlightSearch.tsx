'use client';

import Link from 'next/link';
import { useCallback, useMemo, useState } from 'react';
import { SearchBar } from '@/components/ui/SearchBar';
import { useCommandSearch } from '@/components/search/CommandSearchContext';
import { SearchIndexResultList, searchIndexNavigateMapHref } from '@/components/search/SearchIndexResults';
import { useSearchIndex } from '@/components/search/useSearchIndex';
import { useMapHost } from '@/components/map/host/MapHostProvider';
import { parseMapDetailSelection } from '@/lib/maps/map-detail-selection';
import { searchIndexCards } from '@/lib/search-index/search';
import type { SearchIndexCard } from '@/lib/search-index/types';

export function UnifiedMapSpotlightSearch() {
  const { setOpen } = useCommandSearch();
  const { map } = useMapHost();
  const { items, state: indexState, load } = useSearchIndex();
  const [query, setQuery] = useState('');

  const results = useMemo(
    () => searchIndexCards(items, query, { withCoords: true, limit: 24 }),
    [items, query],
  );

  const onFocus = useCallback(() => {
    load();
  }, [load]);

  const flyToCard = useCallback(
    (card: SearchIndexCard) => {
      const mapHref = searchIndexNavigateMapHref(card);
      if (!map || !mapHref) return;
      try {
        const url = new URL(mapHref, window.location.origin);
        const lat = Number(url.searchParams.get('lat'));
        const lng = Number(url.searchParams.get('lng'));
        const zoomParam = Number(url.searchParams.get('zoom') ?? 12);
        if (Number.isFinite(lat) && Number.isFinite(lng)) {
          map.flyTo({
            center: [lng, lat],
            zoom: Number.isFinite(zoomParam) ? zoomParam : 12,
            essential: true,
          });
        }
        const selected = url.searchParams.get('selected');
        if (selected) {
          parseMapDetailSelection(selected);
        }
        window.history.replaceState(window.history.state, '', `${url.pathname}${url.search}`);
      } catch {
        /* invalid href */
      }
      setQuery('');
      (document.activeElement as HTMLElement | null)?.blur?.();
    },
    [map],
  );

  const showResults = query.trim().length > 0;

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center gap-2">
        <div className="min-w-0 flex-1">
          <SearchBar
            value={query}
            onChange={setQuery}
            onFocus={onFocus}
            placeholder="Search places, stations, webcams, pins…"
            label="Search the map"
          />
        </div>
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="shrink-0 rounded-control border border-hairline bg-surface-cream px-2 py-2 text-tag font-bold text-ink-2 hover:bg-surface-gray"
          aria-label="Open spotlight search"
        >
          ⌘K
        </button>
      </div>
      {indexState === 'loading' ? <p className="text-caption text-ink-2">Loading search index…</p> : null}
      {indexState === 'error' ? (
        <p className="text-caption text-ink-2">
          Search index did not load.{' '}
          <button type="button" className="font-bold underline" onClick={() => setOpen(true)}>
            Try spotlight search
          </button>
          .
        </p>
      ) : null}
      {showResults && indexState === 'ready' ? (
        results.length === 0 ? (
          <p className="text-caption text-ink-2">No map matches.</p>
        ) : (
          <div className="max-h-48 overflow-y-auto rounded-control border border-hairline bg-surface">
            <SearchIndexResultList
              listId="unified-map-search"
              results={results}
              activeIndex={0}
              onActiveIndex={() => {}}
              onOpen={flyToCard}
            />
          </div>
        )
      ) : (
        <p className="text-caption text-ink-2">
          Type to find items with a map location.{' '}
          <Link href="/explore" className="font-bold text-ink underline-offset-2 hover:underline">
            Full index
          </Link>
        </p>
      )}
    </div>
  );
}