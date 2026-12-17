'use client';

import { useMemo, useState, useTransition } from 'react';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { DataTable, type DataColumn } from '@/components/ui/DataTable';
import { TableToolbar } from '@/components/ui/TableToolbar';
import { TableFilterSelect } from '@/components/ui/TableFilterSelect';
import { Tag } from '@/components/hub/Button';
import { MapSpotLink } from '@/components/map/MapSpotLink';
import { formatPlaceTemp, formatPlaceWind } from '@/lib/mountain-weather/hub-glance';
import { filterPlaces, sortPlaces, type PlacesSort } from '@/lib/mountain-weather/places-browser';
import type { PlaceBrowseTableRow } from '@/lib/places-browse-data';
import { isPlaceStateCode, PLACE_STATE_CODES, PLACE_STATE_LABELS, type PlaceStateCode } from '@/lib/places-regions';

function pushFilters(
  router: ReturnType<typeof useRouter>,
  pathname: string,
  startTransition: (fn: () => void) => void,
  next: { state: string; region: string; kind: string; view?: string },
) {
  const params = new URLSearchParams();
  if (next.state !== 'all' && isPlaceStateCode(next.state)) params.set('state', next.state);
  if (next.region !== 'all') params.set('region', next.region);
  if (next.kind !== 'all') params.set('kind', next.kind);
  if (next.view === 'map') params.set('view', 'map');
  const q = params.toString();
  startTransition(() => router.push(q ? `${pathname}?${q}` : pathname));
}

const KIND_LABELS: Record<string, string> = {
  mountain: 'Mountain',
  freshwater: 'Freshwater',
  saltwater: 'Saltwater',
};

const SORTS: { id: PlacesSort; label: string }[] = [
  { id: 'elevation', label: 'Elevation' },
  { id: 'name', label: 'Name' },
  { id: 'warmest', label: 'Warmest' },
  { id: 'windiest', label: 'Windiest' },
];

function rowsForKind(rows: PlaceBrowseTableRow[], kind: string) {
  if (kind === 'all') return rows;
  return rows.filter((row) => row.kind === kind);
}

function stateCodesInRows(rows: PlaceBrowseTableRow[]): PlaceStateCode[] {
  const present = new Set(rows.map((row) => row.state.toLowerCase()));
  return PLACE_STATE_CODES.filter((code) => present.has(code));
}

function regionsInRows(rows: PlaceBrowseTableRow[]): [string, string][] {
  const ids = new Map<string, string>();
  for (const row of rows) {
    if (row.sectionId) ids.set(row.sectionId, row.sectionTitle);
  }
  return [...ids.entries()].sort((a, b) => a[1].localeCompare(b[1]));
}

export function PlacesTable({
  rows,
  initialState,
  initialRegion,
  initialKind,
  query: queryProp,
  onQueryChange,
}: {
  rows: PlaceBrowseTableRow[];
  initialState: string;
  initialRegion: string;
  initialKind: string;
  query?: string;
  onQueryChange?: (value: string) => void;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [, startTransition] = useTransition();
  const [localQuery, setLocalQuery] = useState('');
  const query = queryProp ?? localQuery;
  const setQuery = onQueryChange ?? setLocalQuery;
  const [sort, setSort] = useState<PlacesSort>('elevation');
  const state = initialState;
  const region = initialRegion;
  const kind = initialKind;

  const kindScoped = useMemo(() => rowsForKind(rows, kind), [rows, kind]);

  const stateOptions = useMemo(() => {
    const codes = stateCodesInRows(kindScoped);
    return [
      { id: 'all', label: 'All states' },
      ...codes.map((code) => ({ id: code, label: PLACE_STATE_LABELS[code] })),
    ];
  }, [kindScoped]);

  const regionScoped = useMemo(() => {
    let scoped = kindScoped;
    if (state !== 'all') scoped = scoped.filter((row) => row.state === state);
    return scoped;
  }, [kindScoped, state]);

  const regionOptions = useMemo(() => regionsInRows(regionScoped), [regionScoped]);
  const showRegionRow = state !== 'all' && regionOptions.length > 1;

  const shown = useMemo(
    () => sortPlaces(filterPlaces(rows as PlaceBrowseTableRow[], { query, state, region, kind }), sort),
    [rows, query, state, region, kind, sort],
  );

  const filtered = Boolean(query.trim() || state !== 'all' || region !== 'all' || kind !== 'all');

  const setState = (id: string) => {
    pushFilters(router, pathname, startTransition, {
      state: id,
      region: 'all',
      kind,
      view: searchParams.get('view') === 'map' ? 'map' : undefined,
    });
  };

  const setRegion = (id: string) => {
    pushFilters(router, pathname, startTransition, {
      state,
      region: id,
      kind,
      view: searchParams.get('view') === 'map' ? 'map' : undefined,
    });
  };

  const setKind = (id: string) => {
    const scoped = rowsForKind(rows, id);
    const codes = new Set(stateCodesInRows(scoped));
    const nextState = state !== 'all' && !codes.has(state as PlaceStateCode) ? 'all' : state;
    pushFilters(router, pathname, startTransition, {
      state: nextState,
      region: nextState === 'all' ? 'all' : region,
      kind: id,
      view: searchParams.get('view') === 'map' ? 'map' : undefined,
    });
  };

  const columns: DataColumn<PlaceBrowseTableRow>[] = [
    {
      id: 'name',
      header: 'Place',
      sticky: true,
      sortValue: (row) => row.name,
      cell: (row) => {
        const map = row.kind === 'mountain' ? 'weather' : 'fishing';
        return (
          <span className="flex items-center gap-2 whitespace-normal">
            <Link href={row.href} className="min-w-0 whitespace-normal font-bold leading-tight underline">
              {row.name}
            </Link>
            {row.lat != null && row.lng != null && (row.lat !== 0 || row.lng !== 0) ? (
              <MapSpotLink map={map} lat={row.lat} lng={row.lng} label={row.name} />
            ) : null}
          </span>
        );
      },
    },
    {
      id: 'kind',
      header: 'Kind',
      sortValue: (row) => row.kind,
      cell: (row) => KIND_LABELS[row.kind] ?? row.kind,
    },
    {
      id: 'state',
      header: 'State',
      sortValue: (row) => row.state,
      cell: (row) => row.state.toUpperCase(),
    },
    {
      id: 'region',
      header: 'Region',
      sortValue: (row) => row.sectionTitle,
      cell: (row) => row.sectionTitle || '—',
    },
    {
      id: 'elevation',
      header: 'Elevation',
      shortHeader: 'Elev',
      align: 'right',
      sortValue: (row) => row.elevationFt,
      cell: (row) =>
        row.elevationFt != null ? (
          <>
            <span className="md:hidden">{`${(row.elevationFt / 1000).toFixed(1)}k`}</span>
            <span className="hidden md:inline">{`${row.elevationFt.toLocaleString('en-US')} ft`}</span>
          </>
        ) : (
          '—'
        ),
    },
    {
      id: 'now',
      header: 'Forecast now',
      shortHeader: 'Now',
      align: 'right',
      sortValue: (row) => row.tempF,
      cell: (row) =>
        row.hasForecast ? (
          <span className="tabular-nums">
            <span className="block font-bold">{formatPlaceTemp(row.tempF)}</span>
            <span className="text-caption text-ink-2">{formatPlaceWind(row.wind)}</span>
          </span>
        ) : (
          '—'
        ),
    },
    {
      id: 'tags',
      header: 'Notes',
      wrap: true,
      sortValue: () => '',
      cell: (row) => (
        <span className="flex flex-wrap gap-1 py-0.5">
          {row.isBase ? <Tag kind="gray" className="max-w-none whitespace-normal">Base</Tag> : null}
          {row.alert ? <Tag kind="warn" className="max-w-none whitespace-normal">{row.alert.event}</Tag> : null}
          {row.snow ? <Tag kind="outline" className="max-w-none whitespace-normal">{row.snow.label}</Tag> : null}
        </span>
      ),
    },
  ];

  return (
    <div className="table-stack">
      <TableToolbar
        shown={shown.length}
        total={rows.length}
        countLabel={(shownCount, total) =>
          `${shownCount.toLocaleString('en-US')} ${shownCount === 1 ? 'place' : 'places'}${total != null && total !== shownCount ? ` of ${total.toLocaleString('en-US')}` : ''}`
        }
      >
        <div className="filter-pills-row flex flex-wrap items-center gap-2">
          <TableFilterSelect
            label="Kind"
            value={kind}
            onChange={setKind}
            options={[
              { id: 'all', label: 'All kinds' },
              { id: 'mountain', label: 'Mountains' },
              { id: 'freshwater', label: 'Freshwater' },
              { id: 'saltwater', label: 'Saltwater' },
            ]}
          />
          <TableFilterSelect label="State" value={state} onChange={setState} options={stateOptions} />
          {showRegionRow ? (
            <TableFilterSelect
              label="Region"
              value={region}
              onChange={setRegion}
              options={[{ id: 'all', label: 'All regions' }, ...regionOptions.map(([id, label]) => ({ id, label }))]}
            />
          ) : null}
          <TableFilterSelect
            label="Sort"
            value={sort}
            onChange={(id) => setSort(id as PlacesSort)}
            options={SORTS.map((s) => ({ id: s.id, label: s.label }))}
          />
        </div>
      </TableToolbar>
      <DataTable
        rows={shown as PlaceBrowseTableRow[]}
        columns={columns}
        rowKey={(row) => row.id}
        empty={rows.length === 0 ? 'No places yet.' : filtered ? 'Nothing matches.' : 'No places match.'}
        defaultSort={{ id: 'elevation', dir: 'desc' }}
      />
      <p className="text-meta text-ink-2">
        Mountains show NWS grid &quot;now&quot; from the weather hub when available. Fishing rows open live USGS or NOAA
        place pages.
      </p>
    </div>
  );
}