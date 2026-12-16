'use client';

import { useMemo, useState, useTransition } from 'react';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { DataTable, type DataColumn } from '@/components/ui/DataTable';
import { FilterPills } from '@/components/ui/FilterPills';
import { SearchBar } from '@/components/ui/SearchBar';
import { TableToolbar } from '@/components/ui/TableToolbar';
import { chipClass, Tag } from '@/components/hub/Button';
import { MapSpotLink } from '@/components/map/MapSpotLink';
import { formatPlaceTemp, formatPlaceWind } from '@/lib/mountain-weather/hub-glance';
import { filterPlaces, sortPlaces, type PlacesSort } from '@/lib/mountain-weather/places-browser';
import type { PlaceBrowseTableRow } from '@/lib/places-browse-data';
import { isRegionCode } from '@/lib/regions';
import { MOUNTAIN_STATES } from '@/lib/mountain-weather/places';

function pushFilters(
  router: ReturnType<typeof useRouter>,
  pathname: string,
  startTransition: (fn: () => void) => void,
  next: { state: string; region: string; view?: string },
) {
  const params = new URLSearchParams();
  if (next.state !== 'all' && isRegionCode(next.state)) params.set('state', next.state);
  if (next.region !== 'all') params.set('region', next.region);
  if (next.view === 'map') params.set('view', 'map');
  const q = params.toString();
  startTransition(() => router.push(q ? `${pathname}?${q}` : pathname));
}

const SORTS: { id: PlacesSort; label: string }[] = [
  { id: 'elevation', label: 'Elevation' },
  { id: 'name', label: 'Name' },
  { id: 'warmest', label: 'Warmest' },
  { id: 'windiest', label: 'Windiest' },
];

export function PlacesTable({
  rows,
  initialState,
  initialRegion,
}: {
  rows: PlaceBrowseTableRow[];
  initialState: string;
  initialRegion: string;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [, startTransition] = useTransition();
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState<PlacesSort>('elevation');
  const state = initialState;
  const region = initialRegion;

  const regions = useMemo(() => {
    const ids = new Map<string, string>();
    for (const row of rows) {
      if (row.sectionId) ids.set(row.sectionId, row.sectionTitle);
    }
    return [...ids.entries()].sort((a, b) => a[1].localeCompare(b[1]));
  }, [rows]);

  const shown = useMemo(
    () => sortPlaces(filterPlaces(rows, { query, state, region }), sort),
    [rows, query, state, region, sort],
  );

  const filtered = Boolean(query.trim() || state !== 'all' || region !== 'all');

  const setState = (id: string) => {
    pushFilters(router, pathname, startTransition, {
      state: id,
      region: id === 'all' ? region : 'all',
      view: searchParams.get('view') === 'map' ? 'map' : undefined,
    });
  };

  const setRegion = (id: string) => {
    pushFilters(router, pathname, startTransition, {
      state,
      region: id,
      view: searchParams.get('view') === 'map' ? 'map' : undefined,
    });
  };

  const columns: DataColumn<PlaceBrowseTableRow>[] = [
    {
      id: 'name',
      header: 'Place',
      sticky: true,
      sortValue: (row) => row.name,
      cell: (row) => (
        <span className="flex items-center gap-2 whitespace-normal">
          <Link href={row.href} className="min-w-0 whitespace-normal font-bold leading-tight underline">
            {row.name}
          </Link>
          <MapSpotLink map="weather" lat={row.lat} lng={row.lng} label={row.name} />
        </span>
      ),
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
      cell: (row) => row.sectionTitle,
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
      sortValue: () => '',
      cell: (row) => (
        <span className="flex flex-wrap gap-1">
          {row.isBase ? <Tag kind="gray">Base</Tag> : null}
          {row.alert ? <Tag kind="warn">{row.alert.event}</Tag> : null}
          {row.snow ? <Tag kind="outline">{row.snow.label}</Tag> : null}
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
        search={<SearchBar value={query} onChange={setQuery} placeholder="Mountain or region name" />}
      >
        <FilterPills
          label="State"
          value={state}
          onChange={setState}
          options={[
            { id: 'all', label: 'All' },
            ...MOUNTAIN_STATES.map((s) => ({ id: s.code, label: s.name })),
          ]}
        />
        {regions.length > 1 ? (
          <FilterPills
            label="Region"
            value={region}
            onChange={setRegion}
            options={[{ id: 'all', label: 'All' }, ...regions.map(([id, label]) => ({ id, label }))]}
          />
        ) : null}
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Sort">
          <span className="text-meta font-semibold text-ink-2">Sort</span>
          {SORTS.map((s) => (
            <button
              key={s.id}
              type="button"
              className={chipClass(sort === s.id, 'min-h-11')}
              aria-pressed={sort === s.id}
              onClick={() => setSort(s.id)}
            >
              {s.label}
            </button>
          ))}
        </div>
      </TableToolbar>
      <DataTable
        rows={shown}
        columns={columns}
        rowKey={(row) => row.id}
        empty={rows.length === 0 ? 'No places yet.' : filtered ? 'Nothing matches.' : 'No places match.'}
        defaultSort={{ id: 'elevation', dir: 'desc' }}
      />
      <p className="text-meta text-ink-2">
        NWS grid forecast values for each mountain&apos;s point — not live station readings. Open a row for hourly detail,
        nearby measurements, snow, and radar.
      </p>
    </div>
  );
}