'use client';

import Link from 'next/link';
import { BrowseTable } from '@/components/ui/BrowseTable';
import type { DataColumn } from '@/components/ui/DataTable';
import { formatEt } from '@/lib/mountain-weather/format-display';
import type { PlaceForecastRow } from '@/lib/weather-hub';

const round = (n: number | null) => (n == null ? '—' : `${Math.round(n)}°`);

/** Mph from a wind label like "NW 15 to 25 mph"; the larger number, for sorting. */
function windSort(label: string | null): number {
  const nums = (label ?? '').match(/\d+/g)?.map(Number) ?? [];
  return nums.length ? Math.max(...nums) : -1;
}

const columns: DataColumn<PlaceForecastRow>[] = [
  {
    id: 'place',
    header: 'Place',
    sticky: true,
    sortValue: (row) => row.glance.title,
    cell: (row) => (
      <span className="block whitespace-normal md:whitespace-nowrap">
        <Link href={row.glance.href} className="font-bold">{row.glance.title}</Link>
        <span className="block text-xs text-ink-2">
          {row.state.toUpperCase()} · {row.section}
          {row.elevationFt != null ? ` · ${row.elevationFt.toLocaleString('en-US')} ft` : ''}
        </span>
      </span>
    ),
  },
  { id: 'high', header: 'High', align: 'right', sortValue: (row) => row.glance.high, cell: (row) => round(row.glance.high) },
  { id: 'low', header: 'Low', align: 'right', sortValue: (row) => row.glance.low, cell: (row) => round(row.glance.low) },
  {
    id: 'precip',
    header: 'Precip',
    align: 'right',
    sortValue: (row) => row.glance.precip,
    cell: (row) => (row.glance.precip == null ? '—' : `${Math.round(row.glance.precip)}%`),
  },
  { id: 'wind', header: 'Wind', align: 'right', sortValue: (row) => windSort(row.glance.wind), cell: (row) => row.glance.wind ?? '—' },
  {
    id: 'updated',
    header: 'Updated',
    shortHeader: 'Upd.',
    align: 'right',
    hint: 'When the National Weather Service last updated the grid forecast for this place (Eastern time).',
    sortValue: (row) => {
      if (!row.issuedAt) return null;
      const t = new Date(row.issuedAt).getTime();
      return Number.isFinite(t) ? t : null;
    },
    cell: (row) => (
      <span className="block min-w-28 text-caption [overflow-wrap:anywhere] sm:whitespace-nowrap">
        {formatEt(row.issuedAt)}
      </span>
    ),
  },
  { id: 'sky', header: 'Forecast', sortValue: (row) => row.glance.phrase, cell: (row) => row.glance.phrase },
];

/** Every place's NWS forecast in one sortable list. These are forecasts, not readings. */
export function ForecastTable({ rows }: { rows: PlaceForecastRow[] }) {
  return (
    <BrowseTable
      rows={rows}
      columns={columns}
      rowKey={(row) => row.id}
      empty="No forecasts loaded."
      defaultSort={{ id: 'place', dir: 'asc' }}
      placeholder="Place, state or region"
      searchText={(row) => `${row.glance.title} ${row.state} ${row.section}`}
      facets={[{ id: 'state', label: 'State', value: (row) => row.state.toUpperCase() }]}
    />
  );
}
