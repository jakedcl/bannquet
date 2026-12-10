'use client';

import Link from 'next/link';
import { BrowseTable } from '@/components/ui/BrowseTable';
import type { DataColumn } from '@/components/ui/DataTable';
import type { SunMoonRow } from '@/lib/mountain-weather/sun-moon-rows';

const dash = '—';

const columns: DataColumn<SunMoonRow>[] = [
  {
    id: 'place',
    header: 'Place',
    sticky: true,
    sortValue: (row) => row.name,
    cell: (row) => (
      <span className="block whitespace-normal md:whitespace-nowrap">
        <Link href={row.href} className="font-bold">{row.name}</Link>
        <span className="block text-xs text-ink-2">{row.state.toUpperCase()} · {row.sectionTitle}</span>
      </span>
    ),
  },
  { id: 'rise', header: 'Sunrise', sortValue: (row) => row.sunrise, cell: (row) => <span className="whitespace-nowrap">{row.sunrise ?? dash}</span> },
  { id: 'set', header: 'Sunset', sortValue: (row) => row.sunset, cell: (row) => <span className="whitespace-nowrap">{row.sunset ?? dash}</span> },
  { id: 'length', header: 'Daylight', sortValue: (row) => row.dayLength, cell: (row) => <span className="whitespace-nowrap">{row.dayLength ?? dash}</span> },
  {
    id: 'moon',
    header: 'Moon',
    sortValue: (row) => row.moonPhase,
    cell: (row) => <span className="whitespace-nowrap">{row.moonPhase ?? dash}{row.moonIllumination ? ` · ${row.moonIllumination}` : ''}</span>,
  },
];

/** Today's sun and moon times for every mountain place. */
export function SunMoonTable({ rows }: { rows: SunMoonRow[] }) {
  return (
    <BrowseTable
      rows={rows}
      columns={columns}
      rowKey={(row) => row.id}
      empty="No places match."
      defaultSort={{ id: 'place', dir: 'asc' }}
      placeholder="Search places"
      searchText={(row) => `${row.name} ${row.sectionTitle} ${row.state}`}
    />
  );
}
