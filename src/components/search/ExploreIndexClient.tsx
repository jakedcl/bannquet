'use client';

import Link from 'next/link';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { SearchBar } from '@/components/ui/SearchBar';
import { HubPage } from '@/components/hub/Page';
import {
  FILTER_URL_QUERY_DEBOUNCE_MS,
  buildFilterSearchParams,
  filterHref,
  readLocationQuery,
  replaceFilterLocation,
  shouldAdoptUrlQuery,
} from '@/components/catalog/filter-url-build';
import { SearchIndexFilterPills, SearchIndexResultList } from '@/components/search/SearchIndexResults';
import { useSearchIndex } from '@/components/search/useSearchIndex';
import { searchIndexCards } from '@/lib/search-index/search';
import type { IndexItemDomain, SearchIndexFilter } from '@/lib/search-index/types';
import { SEARCH_INDEX_TYPE_LABELS } from '@/lib/search-index/types';

const FILTER_KEYS = ['type', 'state', 'domain'] as const;

type ExploreUrlState = {
  q: string;
  picked: Record<string, string>;
};

function readExploreState(): ExploreUrlState {
  if (typeof window === 'undefined') return { q: '', picked: {} };
  const params = new URLSearchParams(window.location.search);
  return {
    q: params.get('q') ?? '',
    picked: {
      type: params.get('type') ?? 'all',
      state: params.get('state') ?? 'all',
      domain: params.get('domain') ?? 'all',
    },
  };
}

const STATE_OPTIONS = ['all', 'NY', 'VT', 'NH', 'ME', 'CT', 'MA', 'NJ', 'PA'] as const;
const DOMAIN_OPTIONS: Array<'all' | IndexItemDomain> = [
  'all',
  'mountain',
  'freshwater',
  'saltwater',
  'weather',
  'community',
];

export function ExploreIndexClient() {
  const { items, state: indexState, load } = useSearchIndex();
  const pendingHistoryQ = useRef<string | null>(null);
  const [urlState, setUrlState] = useState<ExploreUrlState>(() => readExploreState());
  const [draftQ, setDraftQ] = useState(() => readExploreState().q);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    const onPop = () => {
      const next = readExploreState();
      setUrlState(next);
      setDraftQ(next.q);
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const syncUrl = useCallback(
    (patch: Partial<ExploreUrlState>) => {
      const merged: ExploreUrlState = {
        q: patch.q ?? urlState.q,
        picked: { ...urlState.picked, ...patch.picked },
      };
      setUrlState(merged);
      const params = buildFilterSearchParams(new URLSearchParams(), [...FILTER_KEYS], merged, {
        q: merged.q,
        picked: merged.picked,
      });
      const href = filterHref('/explore', params);
      pendingHistoryQ.current = merged.q.trim();
      replaceFilterLocation(href);
    },
    [urlState],
  );

  useEffect(() => {
    const handle = window.setTimeout(() => {
      const trimmed = draftQ.trim();
      if (trimmed === urlState.q.trim()) return;
      syncUrl({ q: draftQ });
    }, FILTER_URL_QUERY_DEBOUNCE_MS);
    return () => window.clearTimeout(handle);
  }, [draftQ, syncUrl, urlState.q]);

  useEffect(() => {
    const urlQ = readLocationQuery();
    if (shouldAdoptUrlQuery(draftQ, urlQ, pendingHistoryQ.current)) {
      setDraftQ(urlQ);
      setUrlState((prev) => ({ ...prev, q: urlQ }));
    }
    pendingHistoryQ.current = null;
  }, [draftQ]);

  const typeFilter = (urlState.picked.type ?? 'all') as SearchIndexFilter;
  const stateFilter = urlState.picked.state ?? 'all';
  const domainFilter = (urlState.picked.domain ?? 'all') as 'all' | IndexItemDomain;

  const results = useMemo(() => {
    return searchIndexCards(items, draftQ, {
      filter: typeFilter,
      state: stateFilter === 'all' ? undefined : stateFilter,
      domain: domainFilter === 'all' ? undefined : domainFilter,
      limit: 80,
    });
  }, [items, draftQ, typeFilter, stateFilter, domainFilter]);

  const setPicked = (key: string, value: string) => {
    syncUrl({ picked: { [key]: value } });
  };

  return (
    <HubPage
      title="Explore"
      subtitle="Search every place, station, webcam, alert, map, and community item on Bannquet."
      width="4xl"
    >
      <div className="directory-stack">
        <SearchBar
          value={draftQ}
          onChange={setDraftQ}
          placeholder="Search mountains, rivers, stations, webcams, alerts…"
          label="Search the index"
        />
        <SearchIndexFilterPills
          filter={typeFilter}
          onFilter={(type) => setPicked('type', type)}
        />
        <div className="flex flex-wrap items-center gap-2">
          <label className="flex items-center gap-2 text-caption font-bold text-ink-2">
            State
            <select
              className="min-h-9 rounded-control border border-hairline bg-surface px-2 text-caption text-ink"
              value={stateFilter}
              onChange={(event) => setPicked('state', event.target.value)}
            >
              {STATE_OPTIONS.map((state) => (
                <option key={state} value={state}>
                  {state === 'all' ? 'All states' : state}
                </option>
              ))}
            </select>
          </label>
          <label className="flex items-center gap-2 text-caption font-bold text-ink-2">
            Domain
            <select
              className="min-h-9 rounded-control border border-hairline bg-surface px-2 text-caption text-ink"
              value={domainFilter}
              onChange={(event) => setPicked('domain', event.target.value)}
            >
              {DOMAIN_OPTIONS.map((domain) => (
                <option key={domain} value={domain}>
                  {domain === 'all' ? 'All domains' : domain}
                </option>
              ))}
            </select>
          </label>
        </div>
        <div className="min-h-[12rem] rounded-panel border border-hairline bg-surface">
          {indexState === 'loading' ? (
            <p className="px-4 py-6 text-caption text-ink-2">Loading index…</p>
          ) : indexState === 'error' ? (
            <p className="px-4 py-6 text-caption text-ink-2">The index did not load. Try again in a minute.</p>
          ) : results.length === 0 ? (
            <p className="px-4 py-6 text-caption text-ink-2">
              {draftQ.trim() ? 'No matches.' : `Pick a filter or type to search ${Object.values(SEARCH_INDEX_TYPE_LABELS).join(', ')}.`}
            </p>
          ) : (
            <SearchIndexResultList
              listId="explore-results"
              results={results}
              activeIndex={0}
              onActiveIndex={() => {}}
              onOpen={(card) => {
                window.location.href = card.href;
              }}
            />
          )}
        </div>
        <p className="text-caption text-ink-2">
          Tip: press <kbd className="rounded border border-hairline px-1 font-bold text-ink">⌘K</kbd> anywhere for the
          spotlight palette, or open the{' '}
          <Link href="/map" className="font-bold text-ink underline-offset-2 hover:underline">
            map
          </Link>{' '}
          to search with coordinates.
        </p>
      </div>
    </HubPage>
  );
}