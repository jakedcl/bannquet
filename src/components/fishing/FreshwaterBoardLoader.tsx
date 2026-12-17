'use client';

import { useCallback, useEffect, useState } from 'react';
import { FreshwaterBoard } from '@/components/fishing/FreshwaterBoard';
import { FreshwaterFilterBar } from '@/components/fishing/FreshwaterFilterBar';
import type { FreshwaterSortToggle } from '@/lib/fishing/freshwater-filter-ui';
import { Card } from '@/components/hub/Card';
import { LoadingLines } from '@/components/ui/LoadingLines';
import { FRESHWATER_BOARD_DEFAULT_LIMIT } from '@/lib/fishing/freshwater-board-query';
import { hydrateWireRows, type FreshwaterBoardPayload } from '@/lib/fishing/freshwater-page-data';
import type { FreshwaterStateFilter, FreshwaterTab, OutboundLink } from '@/lib/fishing/freshwater-states';
import type { FreshwaterRow } from '@/lib/fishing/freshwater-rows';

function boardUrl(
  state: FreshwaterStateFilter,
  tab: FreshwaterTab,
  opts: { q: string; kind: string; offset: number; limit: number },
): string {
  const params = new URLSearchParams();
  if (state !== 'all') params.set('state', state);
  if (tab !== 'all') params.set('tab', tab);
  if (opts.q) params.set('q', opts.q);
  if (opts.kind !== 'all') params.set('kind', opts.kind);
  if (opts.offset > 0) params.set('offset', String(opts.offset));
  if (opts.limit !== FRESHWATER_BOARD_DEFAULT_LIMIT) params.set('limit', String(opts.limit));
  const query = params.toString();
  return query ? `/api/fishing/freshwater-board?${query}` : '/api/fishing/freshwater-board';
}

function Outbound({ links }: { links: OutboundLink[] }) {
  if (links.length === 0) return null;
  return (
    <ul className="mt-3 space-y-2">
      {links.map((link) => (
        <li key={link.href} className="text-sm">
          <a href={link.href} target="_blank" rel="noopener noreferrer" className="font-bold underline">{link.label}</a>
          {' '}
          {link.note}
        </li>
      ))}
    </ul>
  );
}

export function FreshwaterBoardLoader({
  state,
  tab,
}: {
  state: FreshwaterStateFilter;
  tab: FreshwaterTab;
}) {
  const [meta, setMeta] = useState<Omit<FreshwaterBoardPayload, 'rows'> | null>(null);
  const [rows, setRows] = useState<FreshwaterRow[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [query, setQuery] = useState('');
  const [kind, setKind] = useState('all');
  const [sortToggle, setSortToggle] = useState<FreshwaterSortToggle>('name');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [total, setTotal] = useState(0);
  const [offset, setOffset] = useState(0);

  useEffect(() => {
    const handle = window.setTimeout(() => setDebouncedQuery(query.trim().toLowerCase()), 300);
    return () => window.clearTimeout(handle);
  }, [query]);

  const fetchPage = useCallback(async (append: boolean, nextOffset: number) => {
    if (append) setLoadingMore(true);
    else setLoading(true);
    try {
      const res = await fetch(
        boardUrl(state, tab, { q: debouncedQuery, kind, offset: nextOffset, limit: FRESHWATER_BOARD_DEFAULT_LIMIT }),
      );
      const contentType = res.headers.get('content-type') ?? '';
      if (!contentType.includes('application/json')) {
        if (!append) setError('Freshwater data did not load.');
        return;
      }
      const data = (await res.json()) as FreshwaterBoardPayload & { error?: string };
      if (!res.ok && (!data.rows || data.rows.length === 0)) {
        setError(data.error ?? 'Freshwater data did not load.');
        return;
      }
      const hydrated = hydrateWireRows(data.rows);
      setMeta({
        layout: data.layout,
        total: data.total,
        offset: data.offset,
        limit: data.limit,
        kinds: data.kinds,
        sourceLinks: data.sourceLinks,
        emptyLinks: data.emptyLinks,
        trout: data.trout,
        stockingNote: data.stockingNote,
        stockingTruncated: data.stockingTruncated,
        problems: data.problems ?? [],
        parkingError: data.parkingError,
        parkingTruncated: data.parkingTruncated,
      });
      setTotal(data.total);
      setOffset(nextOffset + hydrated.length);
      setRows((current) => (append ? [...current, ...hydrated] : hydrated));
      setError(null);
    } catch (err) {
      console.error('Freshwater board fetch failed', err);
      if (!append) setError('Freshwater data did not load.');
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  }, [debouncedQuery, kind, state, tab]);

  useEffect(() => {
    queueMicrotask(() => {
      void fetchPage(false, 0);
    });
  }, [fetchPage]);

  const loadMore = () => {
    if (loadingMore || rows.length >= total) return;
    void fetchPage(true, offset);
  };

  if (loading && !meta) {
    return (
      <Card>
        <LoadingLines label="Loading mountain gauges." />
      </Card>
    );
  }

  if (error && rows.length === 0 && !meta) {
    return (
      <Card>
        <p className="text-sm font-bold">{error}</p>
      </Card>
    );
  }

  if (!meta) return null;

  const outbound = meta.sourceLinks.length > 0 ? meta.sourceLinks : meta.emptyLinks;

  return (
    <Card>
      {meta.trout ? (
        <p className="mb-4 text-sm">
          <span className="font-bold">{meta.trout.title}.</span> {meta.trout.detail}{' '}
          <a href={meta.trout.source} target="_blank" rel="noopener noreferrer" className="underline">
            Last checked {meta.trout.checked}
          </a>
        </p>
      ) : null}
      {meta.stockingNote ? <p className="mb-3 text-sm">{meta.stockingNote}</p> : null}
      {meta.problems.map((problem) => <p key={problem} className="mb-3 text-sm font-bold">{problem}</p>)}
      {meta.parkingError ? <p className="mb-3 text-sm font-bold">{meta.parkingError}</p> : null}
      {meta.parkingTruncated ? <p className="mb-3 text-sm font-bold">The parking list hit the request limit, so it may be incomplete.</p> : null}
      {error && rows.length > 0 ? <p className="mb-3 text-sm font-bold">{error}</p> : null}
      <div className="table-stack">
      <FreshwaterFilterBar
        state={state}
        tab={tab}
        layout={meta.layout}
        kinds={meta.kinds}
        query={query}
        kind={kind}
        sortToggle={sortToggle}
        onQueryChange={setQuery}
        onKindChange={setKind}
        onSortChange={setSortToggle}
        resultShown={rows.length}
        resultTotal={total}
      />
      <FreshwaterBoard
        rows={rows}
        layout={meta.layout}
        total={total}
        serverFiltered
        query={query}
        kind={kind}
        sortToggle={sortToggle}
        onLoadMore={rows.length < total ? loadMore : undefined}
        loadingMore={loadingMore}
      />
      </div>
      {meta.stockingTruncated ? <p className="mt-3 text-sm font-bold">The stocking list hit the request limit.</p> : null}
      <Outbound links={outbound} />
    </Card>
  );
}