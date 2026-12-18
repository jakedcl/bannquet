'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { Tag } from '@/components/hub/Button';
import { UnifiedFilterBar } from '@/components/catalog/UnifiedFilterBar';
import { useFilterUrl } from '@/components/catalog/useFilterUrl';
import type { WebcamAvailabilityState } from '@/lib/mountain-weather/webcam-availability';

export type WebcamCardRow = {
  id: string;
  name: string;
  href: string;
  state: string;
  operator: string;
  previewUrl: string | null;
  availability: WebcamAvailabilityState;
};

export function WebcamCardsGrid({ rows }: { rows: WebcamCardRow[] }) {
  const filterUrl = useFilterUrl({
    keys: ['q', 'state'],
    preserve: ['kind', 'display'],
    defaults: { state: 'all' },
  });
  const query = filterUrl.q;
  const state = filterUrl.picked.state ?? 'all';

  const stateOptions = useMemo(() => {
    const found = new Set(rows.map((r) => r.state));
    return [
      { id: 'all', label: 'All states' },
      ...['ME', 'NH', 'NY', 'VT'].filter((code) => found.has(code)).map((code) => ({ id: code, label: code })),
    ];
  }, [rows]);

  const shown = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return rows.filter((row) => {
      if (needle && !`${row.name} ${row.state} ${row.operator}`.toLowerCase().includes(needle)) return false;
      if (state !== 'all' && row.state !== state) return false;
      return true;
    });
  }, [rows, query, state]);

  return (
    <div>
      <UnifiedFilterBar
        query={query}
        onQueryChange={filterUrl.setQuery}
        searchPlaceholder="Camera, mountain or state"
        shown={shown.length}
        total={rows.length}
        hasActiveFilters={Boolean(query.trim() || state !== 'all')}
        onReset={() => filterUrl.reset()}
        groups={
          stateOptions.length > 2
            ? [
                {
                  id: 'state',
                  label: 'State',
                  value: state,
                  options: stateOptions,
                  onChange: (id) => filterUrl.setFacet('state', id),
                },
              ]
            : []
        }
      />
      <ul className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {shown.map((row) => (
          <li key={row.id}>
            <Link href={row.href} className="group block overflow-hidden rounded-card border border-hairline bg-surface well">
              <PreviewThumb row={row} />
              <div className="space-y-1 px-2.5 py-2">
                <p className="font-bold leading-snug group-hover:underline">{row.name}</p>
                <p className="text-caption text-ink-2">
                  {row.state} · {row.operator}
                </p>
                {row.availability === 'down' ? (
                  <Tag kind="outline">Unavailable</Tag>
                ) : row.availability === 'unknown' ? (
                  <Tag kind="outline">Status unknown</Tag>
                ) : null}
              </div>
            </Link>
          </li>
        ))}
      </ul>
      {shown.length === 0 ? <p className="mt-4 text-sm text-ink-2">No cameras match your filters.</p> : null}
    </div>
  );
}

function PreviewThumb({ row }: { row: WebcamCardRow }) {
  const [failed, setFailed] = useState(false);
  const unavailable = row.availability === 'down';
  if (!row.previewUrl || failed || unavailable) {
    return (
      <div className="flex aspect-video items-center justify-center bg-surface-gray text-center text-caption text-ink-2">
        {unavailable ? 'Camera unavailable' : 'No preview'}
      </div>
    );
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={row.previewUrl}
      alt=""
      loading="lazy"
      decoding="async"
      className="aspect-video w-full object-cover bg-black"
      onError={() => setFailed(true)}
    />
  );
}