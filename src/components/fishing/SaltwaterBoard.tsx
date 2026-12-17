'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import { DataTable, type DataColumn } from '@/components/ui/DataTable';
import { UnifiedFilterBar } from '@/components/catalog/UnifiedFilterBar';
import { hydrateSaltwaterWireRows, saltwaterSearchHaystack } from '@/lib/fishing/saltwater-board-query';
import { SALTWATER_STATE_FILTERS, saltwaterHref, type SaltwaterRow, type SaltwaterStateFilter } from '@/lib/fishing/saltwater-rows';

const DASH = '—';
const STATEN_ISLAND = 'Staten Island';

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

function stationCell(link: { label: string; href: string; miles: number } | null) {
  if (!link) return <span title="No station within 15 miles">{DASH}</span>;
  return (
    <Link href={link.href} className="underline">
      {link.label} · {link.miles} mi
    </Link>
  );
}

export function SaltwaterBoard({ state }: { state: SaltwaterStateFilter }) {
  const [query, setQuery] = useState('');
  const [kind, setKind] = useState('all');
  const [area, setArea] = useState('all');
  const router = useRouter();
  const [rows, setRows] = useState<SaltwaterRow[]>([]);
  const [problems, setProblems] = useState<string[]>([]);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');

  useEffect(() => {
    let cancelled = false;
    const params = new URLSearchParams();
    if (state !== 'all') params.set('state', state);
    void fetch(`/api/fishing/saltwater-places?${params.toString()}`)
      .then(async (response) => {
        if (!response.ok) throw new Error(String(response.status));
        return response.json() as Promise<{ rows: SaltwaterRow[]; problems: string[] }>;
      })
      .then((body) => {
        if (cancelled) return;
        setRows(hydrateSaltwaterWireRows(body.rows));
        setProblems(body.problems);
        setStatus('ready');
      })
      .catch(() => {
        if (!cancelled) setStatus('error');
      });
    return () => {
      cancelled = true;
    };
  }, [state]);

  const kinds = useMemo(
    () => [...new Set(rows.map((row) => row.kind))].sort((a, b) => a.localeCompare(b)),
    [rows],
  );

  const hasStatenIsland = useMemo(() => rows.some((row) => row.town === STATEN_ISLAND), [rows]);

  const shown = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return rows.filter((row) => {
      if (kind !== 'all' && row.kind !== kind) return false;
      if (area === STATEN_ISLAND && row.town !== STATEN_ISLAND) return false;
      if (!needle) return true;
      const haystack = row.search || saltwaterSearchHaystack(row);
      return haystack.includes(needle);
    });
  }, [area, kind, query, rows]);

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
    {
      id: 'tide',
      header: 'Tide station',
      hint: 'Nearest NOAA tide station. Tide times are predicted, not measured. A dash means none within 15 miles.',
      sortValue: (row) => row.tide?.miles ?? null,
      cell: (row) => stationCell(row.tide),
    },
    {
      id: 'sensor',
      header: 'Temp and wind sensor',
      shortHeader: 'Sensor',
      hint: 'Nearest NOAA station with a live water-temperature sensor. Readings are measured there. A dash means none within 15 miles.',
      sortValue: (row) => row.sensor?.miles ?? null,
      cell: (row) => stationCell(row.sensor),
    },
    { id: 'detail', header: 'Detail', sortValue: (row) => row.status, cell: (row) => line(row.status) },
    { id: 'source', header: 'Source', sortValue: (row) => row.sourceName, cell: sourceCell },
  ];

  return (
    <div className="space-y-4">
      <p className="text-sm">
        <Link href="/map/fishing" className="inline-flex min-h-10 items-center font-bold underline">
          Open fishing map
        </Link>
      </p>
      {status === 'loading' ? <p className="text-sm">Loading coastal places…</p> : null}
      {status === 'error' ? <p className="text-sm font-bold">Coastal places did not load.</p> : null}
      {problems.map((problem) => (
        <p key={problem} className="text-sm font-bold">{problem}</p>
      ))}
      {status === 'ready' ? (
        <div className="table-stack">
          <UnifiedFilterBar
            query={query}
            onQueryChange={setQuery}
            searchPlaceholder="Spot, town, or detail"
            shown={shown.length}
            total={rows.length}
            groups={[
              {
                id: 'state',
                label: 'State',
                value: state,
                options: SALTWATER_STATE_FILTERS.map((item) => ({ id: item.code, label: item.label })),
                onChange: (id) => router.push(saltwaterHref(id as SaltwaterStateFilter, 'spots')),
              },
              ...(kinds.length > 1
                ? [{
                    id: 'type',
                    label: 'Type',
                    value: kind,
                    options: [{ id: 'all', label: 'All types' }, ...kinds.map((item) => ({ id: item, label: item }))],
                    onChange: setKind,
                  }]
                : []),
              ...(hasStatenIsland
                ? [{
                    id: 'area',
                    label: 'Area',
                    value: area,
                    options: [{ id: 'all', label: 'All areas' }, { id: STATEN_ISLAND, label: STATEN_ISLAND }],
                    onChange: setArea,
                  }]
                : []),
            ]}
          />
          <DataTable
            rows={shown}
            onRowClick={(row) => {
              if (row.href && !row.external) router.push(row.href);
            }}
            columns={columns}
            rowKey={(row) => row.id}
            empty={query.trim() || kind !== 'all' ? 'Nothing matches.' : 'Nothing listed for this filter.'}
            defaultSort={{ id: 'name', dir: 'asc' }}
            collapsed
          />
        </div>
      ) : null}
    </div>
  );
}