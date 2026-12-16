'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { DataTable, type DataColumn } from '@/components/ui/DataTable';
import { FilterPills } from '@/components/ui/FilterPills';
import { SearchBar } from '@/components/ui/SearchBar';
import { TableToolbar } from '@/components/ui/TableToolbar';
import { MapSpotLink } from '@/components/map/MapSpotLink';
import { PeakCheck } from '@/components/peaks/PeakCheck';

export type PeakTableRow = {
  slug: string;
  name: string;
  elevationFt: number;
  lat: number;
  lng: number;
  state: string;
  /** Approved members who have logged this peak at least once. */
  hikedBy: number;
  /** How many times the viewer has been up (0 = not yet). */
  mine: number;
};

export function formatHikedBy(count: number): string {
  return count > 0 ? String(count) : '—';
}

const STATE_ORDER = ['NY', 'NH', 'VT', 'ME'];

export function PeaksTable({
  rows,
  canMark,
  signedIn,
}: {
  rows: PeakTableRow[];
  canMark: boolean;
  /** Signed-out visitors have no "been" list, so the Mine filter and column are left out. */
  signedIn: boolean;
}) {
  const [query, setQuery] = useState('');
  const [state, setState] = useState('all');
  const [been, setBeen] = useState('all');
  const states = useMemo(() => {
    const found = new Set(rows.map((row) => row.state));
    return [...STATE_ORDER.filter((code) => found.has(code)), ...[...found].filter((code) => !STATE_ORDER.includes(code)).sort()];
  }, [rows]);

  const shown = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return rows.filter((row) => {
      if (needle && !row.name.toLowerCase().includes(needle)) return false;
      if (state !== 'all' && row.state !== state) return false;
      if (been === 'yes' && row.mine < 1) return false;
      if (been === 'no' && row.mine > 0) return false;
      return true;
    });
  }, [rows, query, state, been]);

  const columns: DataColumn<PeakTableRow>[] = [
    {
      id: 'name',
      header: 'Peak',
      sticky: true,
      sortValue: (row) => row.name,
      cell: (row) => (
        <span className="flex items-center gap-2 whitespace-normal">
          <Link href={`/peaks/${row.slug}`} className="min-w-0 whitespace-normal font-bold leading-tight underline">{row.name}</Link>
          <span className="shrink-0">
            <MapSpotLink map="community" lat={row.lat} lng={row.lng} label={row.name} zoom={13} />
          </span>
        </span>
      ),
    },
    {
      id: 'state',
      header: 'State',
      sortValue: (row) => row.state,
      cell: (row) => row.state,
    },
    {
      id: 'elevation',
      header: 'Elevation',
      shortHeader: 'Elev',
      align: 'right',
      numeric: true,
      sortValue: (row) => row.elevationFt,
      cell: (row) => (
        <>
          <span className="md:hidden">{`${(row.elevationFt / 1000).toFixed(1)}k`}</span>
          <span className="hidden md:inline">{`${row.elevationFt.toLocaleString('en-US')} ft`}</span>
        </>
      ),
    },
    {
      id: 'hikedBy',
      header: 'Hiked by',
      shortHeader: 'Crew',
      align: 'right',
      numeric: true,
      hint: 'Approved members who have logged this peak at least once.',
      sortValue: (row) => row.hikedBy,
      cell: (row) => formatHikedBy(row.hikedBy),
    },
    ...(signedIn
      ? [{
          id: 'you',
          header: 'You',
          sortValue: (row: PeakTableRow) => row.mine,
          cell: (row: PeakTableRow) => canMark ? (
            <PeakCheck peakSlug={row.slug} count={row.mine} />
          ) : (
            <span>{row.mine > 1 ? `✓ ×${row.mine}` : row.mine ? '✓' : '—'}</span>
          ),
        } satisfies DataColumn<PeakTableRow>]
      : []),
  ];

  const filtered = query.trim() || state !== 'all' || been !== 'all';

  return (
    <div className="table-stack">
      <TableToolbar
        shown={shown.length}
        total={rows.length}
        search={
          <SearchBar value={query} onChange={setQuery} placeholder="Peak name" />
        }
      >
        <FilterPills
          label="State"
          value={state}
          onChange={setState}
          options={[{ id: 'all', label: 'All' }, ...states.map((code) => ({ id: code, label: code }))]}
        />
        {signedIn ? (
          <FilterPills
            label="Mine"
            value={been}
            onChange={setBeen}
            options={[
              { id: 'all', label: 'All' },
              { id: 'yes', label: 'Been' },
              { id: 'no', label: 'Not yet' },
            ]}
          />
        ) : null}
      </TableToolbar>
      <DataTable
        rows={shown}
        columns={columns}
        rowKey={(row) => row.slug}
        empty={rows.length === 0 ? 'No peaks yet.' : filtered ? 'Nothing matches.' : 'No peaks match.'}
        defaultSort={{ id: 'name', dir: 'asc' }}
      />
    </div>
  );
}
