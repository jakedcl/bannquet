'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { chipClass } from '@/components/hub/Button';
import { DataTable, type DataColumn } from '@/components/ui/DataTable';
import { FilterPills } from '@/components/ui/FilterPills';
import { SearchBar } from '@/components/ui/SearchBar';
import { TableToolbar } from '@/components/ui/TableToolbar';
import {
  instrumentKind,
  instrumentTag,
  liveProductsText,
  type StationInstrumentKind,
} from '@/lib/fishing/saltwater-instruments';
import type { StationIndexRow } from '@/lib/fishing/saltwater-place';

const DASH = '—';

type Row = StationIndexRow & { kind: StationInstrumentKind };

const columns: DataColumn<Row>[] = [
  {
    id: 'name',
    header: 'Tide station',
    sticky: true,
    sortValue: (row) => row.name,
    cell: (row) => (
      <Link href={`/fishing/saltwater/station/${row.slug ?? row.id}`} className="font-bold underline">
        {row.name}
      </Link>
    ),
  },
  { id: 'state', header: 'State', sortValue: (row) => row.state, cell: (row) => row.state || DASH },
  {
    id: 'kind',
    header: 'Instruments',
    hint: 'Prediction only: NOAA calculates the tides and lists no live instrument. Live gauge: NOAA lists a water-level gauge. Live sensors: wind, air or water temperature only.',
    sortValue: (row) => instrumentTag(row.kind),
    cell: (row) => (
      <span title={liveProductsText(row.live) || 'No live instrument listed by NOAA'}>{instrumentTag(row.kind)}</span>
    ),
  },
  { id: 'id', header: 'NOAA ID', sortValue: (row) => row.id, cell: (row) => row.id },
];

/** Every NOAA tide station in the catalog, so none is hidden just because no fishing spot is nearest to it. */
export function SaltwaterStationsTable({ total, withGauge }: { total: number; withGauge: number }) {
  const [open, setOpen] = useState(false);
  const [stations, setStations] = useState<StationIndexRow[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [query, setQuery] = useState('');
  const [state, setState] = useState('all');
  const [kind, setKind] = useState('all');

  useEffect(() => {
    if (!open || stations || failed) return;
    let cancelled = false;
    void fetch('/api/fishing/saltwater-stations')
      .then(async (response) => {
        if (!response.ok) throw new Error(String(response.status));
        return response.json() as Promise<{ stations: StationIndexRow[] }>;
      })
      .then((body) => {
        if (!cancelled) setStations(body.stations);
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });
    return () => {
      cancelled = true;
    };
  }, [open, stations, failed]);

  const rows = useMemo<Row[]>(
    () => (stations ?? []).map((row) => ({ ...row, kind: instrumentKind(row.live) })),
    [stations],
  );
  const states = useMemo(() => [...new Set(rows.map((row) => row.state).filter(Boolean))].sort(), [rows]);
  const shown = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return rows.filter((row) => {
      if (state !== 'all' && row.state !== state) return false;
      if (kind !== 'all' && row.kind !== kind) return false;
      return !needle || `${row.name} ${row.id} ${row.state}`.toLowerCase().includes(needle);
    });
  }, [kind, query, rows, state]);

  return (
    <div className="space-y-3">
      <p className="text-sm text-ink-2">
        NOAA publishes tide predictions at {total} Northeast stations. Most are prediction points with no instrument in the
        water; {withGauge} have a live water-level gauge. Every station is listed here, whether or not a fishing spot is
        nearest to it.
      </p>
      <button
        type="button"
        aria-expanded={open}
        aria-controls="all-tide-stations"
        onClick={() => setOpen((current) => !current)}
        className={chipClass(open, 'min-h-10')}
      >
        {open ? 'Hide all tide stations' : `Show all ${total} tide stations`}
      </button>
      {open ? (
        <div id="all-tide-stations" className="space-y-3">
          {failed ? <p className="text-sm font-bold">Tide stations did not load. Refresh to try again.</p> : null}
          {!stations && !failed ? <p className="text-sm">Loading tide stations…</p> : null}
          {stations ? (
            <div className="table-stack">
              <TableToolbar
                shown={shown.length}
                total={rows.length}
                search={
                  <SearchBar value={query} onChange={setQuery} placeholder="Station name, state, or NOAA ID" />
                }
              >
                <FilterPills
                  label="State"
                  value={state}
                  options={[{ id: 'all', label: 'All' }, ...states.map((item) => ({ id: item, label: item }))]}
                  onChange={setState}
                />
                <FilterPills
                  label="Instruments"
                  value={kind}
                  options={[
                    { id: 'all', label: 'All types' },
                    { id: 'prediction_only', label: 'Prediction only' },
                    { id: 'live_gauge', label: 'Live gauge' },
                    { id: 'live_sensors', label: 'Live sensors' },
                  ]}
                  onChange={setKind}
                />
              </TableToolbar>
              <DataTable
                rows={shown}
                columns={columns}
                rowKey={(row) => row.id}
                empty="Nothing matches."
                defaultSort={{ id: 'name', dir: 'asc' }}
                collapsed
              />
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
