'use client';

import { useEffect, useState } from 'react';
import { FreshwaterBoard } from '@/components/fishing/FreshwaterBoard';
import { Card } from '@/components/hub/Card';
import { LoadingLines } from '@/components/ui/LoadingLines';
import type { FreshwaterBoardPayload } from '@/lib/fishing/freshwater-page-data';
import type { FreshwaterStateFilter, FreshwaterTab, OutboundLink } from '@/lib/fishing/freshwater-states';

function boardUrl(state: FreshwaterStateFilter, tab: FreshwaterTab): string {
  const params = new URLSearchParams();
  if (state !== 'all') params.set('state', state);
  if (tab !== 'all') params.set('tab', tab);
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
  const [payload, setPayload] = useState<FreshwaterBoardPayload | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    (async () => {
      try {
        const res = await fetch(boardUrl(state, tab), { cache: 'no-store' });
        const contentType = res.headers.get('content-type') ?? '';
        if (!res.ok || !contentType.includes('application/json')) {
          if (!cancelled) setError('Freshwater data did not load.');
          return;
        }
        const data = (await res.json()) as FreshwaterBoardPayload;
        if (!cancelled) setPayload(data);
      } catch (err) {
        console.error('Freshwater board fetch failed', err);
        if (!cancelled) setError('Freshwater data did not load.');
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [state, tab]);

  if (error) {
    return (
      <Card>
        <p className="text-sm font-bold">{error}</p>
      </Card>
    );
  }

  if (!payload) {
    return (
      <Card>
        <LoadingLines label="Loading mountain gauges." />
      </Card>
    );
  }

  const outbound = payload.sourceLinks.length > 0 ? payload.sourceLinks : payload.emptyLinks;

  return (
    <Card>
      {payload.trout ? (
        <p className="mb-4 text-sm">
          <span className="font-bold">{payload.trout.title}.</span> {payload.trout.detail}{' '}
          <a href={payload.trout.source} target="_blank" rel="noopener noreferrer" className="underline">
            Last checked {payload.trout.checked}
          </a>
        </p>
      ) : null}
      {payload.stockingNote ? <p className="mb-3 text-sm">{payload.stockingNote}</p> : null}
      {payload.problems.map((problem) => <p key={problem} className="mb-3 text-sm font-bold">{problem}</p>)}
      {payload.parkingError ? <p className="mb-3 text-sm font-bold">{payload.parkingError}</p> : null}
      {payload.parkingTruncated ? <p className="mb-3 text-sm font-bold">The parking list hit the request limit, so it may be incomplete.</p> : null}
      <FreshwaterBoard rows={payload.rows} layout={payload.layout} />
      {payload.stockingTruncated ? <p className="mt-3 text-sm font-bold">The stocking list hit the request limit.</p> : null}
      <Outbound links={outbound} />
    </Card>
  );
}