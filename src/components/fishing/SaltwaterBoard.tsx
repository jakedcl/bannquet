'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { DataTable, type DataColumn } from '@/components/ui/DataTable';
import { FilterPills } from '@/components/ui/FilterPills';
import { SearchBar } from '@/components/ui/SearchBar';
import type { SaltwaterRow } from '@/lib/fishing/saltwater-rows';

const DASH = '—';

function line(value: string | null) {
  if (!value) return DASH;
  return <span className="block max-w-sm truncate" title={value}>{value}</span>;
}

function placeName(row: SaltwaterRow) {
  if (row.href && !row.external) {
    return <Link href={row.href} className="font-bold underline" title={row.name}>{row.name}</Link>;
  }
  if (row.href && row.external) {
    return <a href={row.href} target="_blank" rel="noopener noreferrer" className="font-bold underline" title={row.name}>{row.name}</a>;
  }
  return <span className="font-bold" title={row.name}>{row.name}</span>;
}

function sourceCell(row: SaltwaterRow) {
  if (row.linkOnly) {
    return (
      <span className="text-sm">
        Link only ·{' '}
        <a href={row.sourceHref} target="_blank" rel="noopener noreferrer" className="underline" title={row.sourceName}>
          {row.sourceName.split(' · ')[0]}
        </a>
      </span>
    );
  }
  return (
    <a href={row.sourceHref} target="_blank" rel="noopener noreferrer" className="underline" title={row.sourceName}>
      {row.sourceName}
    </a>
  );
}

function tideCell(row: SaltwaterRow) {
  if (!row.tide) return DASH;
  if (row.tide.external) {
    return (
      <a href={row.tide.href} target="_blank" rel="noopener noreferrer" className="underline" title={row.tide.label}>
        {row.tide.label} (NOAA)
      </a>
    );
  }
  return <Link href={row.tide.href} className="underline">{row.tide.label}</Link>;
}

export function SaltwaterBoard({ rows }: { rows: SaltwaterRow[] }) {
  const [query, setQuery] = useState('');
  const [kind, setKind] = useState('all');

  const kinds = useMemo(
    () => [...new Set(rows.map((row) => row.kind))].sort((a, b) => a.localeCompare(b)),
    [rows],
  );

  const shown = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return rows.filter((row) => {
      if (kind !== 'all' && row.kind !== kind) return false;
      if (!needle) return true;
      return row.search.includes(needle);
    });
  }, [kind, query, rows]);

  const columns: DataColumn<SaltwaterRow>[] = [
    {
      id: 'name',
      header: 'Place',
      sticky: true,
      sortValue: (row) => row.name,
      cell: placeName,
    },
    { id: 'state', header: 'State', sortValue: (row) => row.stateLabel, cell: (row) => row.stateLabel },
    { id: 'kind', header: 'Type', sortValue: (row) => row.kind, cell: (row) => row.kind },
    { id: 'tide', header: 'Nearest tide', sortValue: (row) => row.tide?.label ?? null, cell: tideCell },
    { id: 'detail', header: 'Detail', sortValue: (row) => row.status, cell: (row) => line(row.status) },
    { id: 'source', header: 'Source', sortValue: (row) => row.sourceName, cell: sourceCell },
  ];

  return (
    <div className="space-y-4">
      <p className="text-sm">
        <Link href="/map?basemap=fishing" className="inline-flex min-h-10 items-center font-bold underline">
          Open fishing map
        </Link>
      </p>
      <SearchBar value={query} onChange={setQuery} placeholder="Place, town, or detail" />
      {kinds.length > 1 ? (
        <FilterPills
          label="Type"
          value={kind}
          options={[{ id: 'all', label: 'All types' }, ...kinds.map((item) => ({ id: item, label: item }))]}
          onChange={setKind}
        />
      ) : null}
      <DataTable
        rows={shown}
        columns={columns}
        rowKey={(row) => row.id}
        empty={query.trim() || kind !== 'all' ? 'Nothing matches.' : 'Nothing listed for this filter.'}
        defaultSort={{ id: 'name', dir: 'asc' }}
        collapsed
      />
    </div>
  );
}