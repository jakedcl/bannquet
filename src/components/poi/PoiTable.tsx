'use client';

import { useMemo } from 'react';
import Link from 'next/link';
import { UnifiedFilterBar } from '@/components/catalog/UnifiedFilterBar';
import { useFilterUrl } from '@/components/catalog/useFilterUrl';
import { DataTable, type DataColumn } from '@/components/ui/DataTable';
import { Tag } from '@/components/hub/Button';
import { MapSpotLink } from '@/components/map/MapSpotLink';
import { filterPlaces, sortPlaces } from '@/lib/mountain-weather/places-browser';
import type { PoiBrowseRow } from '@/lib/poi-browse-data';
import {
  POI_KIND_FILTER_OPTIONS,
  POI_KIND_LABELS,
  poiStateFilterOptions,
  regionsInPoiRows,
  rowsForPoiKind,
} from '@/lib/poi-filter-helpers';
import { placesTypeToKind } from '@/lib/conditions/hub-query';
import { mtnForecastPoiLinkedData, mtnPointProductForPlace } from '@/lib/mountain-weather/mtn-point-catalog';

function hubKindOptions() {
  return POI_KIND_FILTER_OPTIONS.map((row) => ({
    id: row.id === 'mountain' ? 'mountains' : row.id,
    label: row.label,
  }));
}

export function PoiTable({
  rows,
  initialState,
  initialRegion,
  initialKind,
  hubPlaces = false,
}: {
  rows: PoiBrowseRow[];
  initialState: string;
  initialRegion: string;
  initialKind: string;
  hubPlaces?: boolean;
}) {
  const filterUrl = useFilterUrl({
    keys: hubPlaces ? ['q', 'state', 'region', 'type'] : ['q', 'state', 'region', 'kind'],
    preserve: hubPlaces ? ['tab', 'view'] : ['view'],
    defaults: hubPlaces
      ? {
          state: initialState,
          region: initialRegion,
          type: initialKind === 'mountain' ? 'mountains' : initialKind,
        }
      : { state: initialState, region: initialRegion, kind: initialKind },
  });
  const query = filterUrl.q;
  const state = filterUrl.picked.state ?? initialState;
  const region = filterUrl.picked.region ?? initialRegion;
  const kind = hubPlaces
    ? placesTypeToKind(filterUrl.picked.type ?? (initialKind === 'mountain' ? 'mountains' : initialKind))
    : (filterUrl.picked.kind ?? initialKind);
  const kindScoped = useMemo(() => rowsForPoiKind(rows, kind), [rows, kind]);
  const stateOptions = useMemo(() => poiStateFilterOptions(kindScoped), [kindScoped]);

  const regionScoped = useMemo(() => {
    let scoped = kindScoped;
    if (state !== 'all') scoped = scoped.filter((row) => row.state === state);
    return scoped;
  }, [kindScoped, state]);

  const regionOptions = useMemo(() => regionsInPoiRows(regionScoped), [regionScoped]);
  const showRegion = state !== 'all' && regionOptions.length > 1;

  const shown: PoiBrowseRow[] = useMemo(
    () => sortPlaces(filterPlaces(rows, { query, state, region, kind }), 'elevation') as PoiBrowseRow[],
    [rows, query, state, region, kind],
  );

  const columns: DataColumn<PoiBrowseRow>[] = [
    {
      id: 'name',
      header: 'Place',
      sticky: true,
      sortValue: (row) => row.name,
      cell: (row) => {
        const map = row.kind === 'mountain' ? 'weather' : 'fishing';
        return (
          <span className="flex min-w-0 flex-col gap-1">
            <span className="flex items-center gap-2">
              <Link href={row.href} title={row.name} className="min-w-0 truncate font-bold leading-tight underline">
                {row.name}
              </Link>
              {row.lat !== 0 || row.lng !== 0 ? (
                <MapSpotLink map={map} lat={row.lat} lng={row.lng} label={row.name} />
              ) : null}
            </span>
            {row.lists.length > 0 ? (
              <span className="flex flex-wrap gap-1">
                {row.lists.map((list) => (
                  <Tag key={list} kind="outline">
                    {list}
                  </Tag>
                ))}
              </span>
            ) : null}
          </span>
        );
      },
    },
    {
      id: 'kind',
      header: 'Category',
      sortValue: (row) => row.kind,
      cell: (row) => POI_KIND_LABELS[row.kind],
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
      id: 'reading',
      header: 'What it has',
      sortValue: (row) => row.kind,
      cell: (row) => {
        if (row.kind === 'mountain' && row.hasForecast) {
          const product = mtnPointProductForPlace(row.id);
          return (
            <span className="text-sm text-ink-2">
              {product ? mtnForecastPoiLinkedData(product) : 'Forecast · stations · webcams'}
            </span>
          );
        }
        return row.kind === 'freshwater' ? (
          <span className="text-sm text-ink-2">USGS river gauge</span>
        ) : (
          <span className="text-sm text-ink-2">Tides · marine · regulations</span>
        );
      },
    },
  ];

  return (
  <div className="table-stack">
    <UnifiedFilterBar
      query={query}
      onQueryChange={filterUrl.setQuery}
      searchPlaceholder="Place, river or town"
      shown={shown.length}
      total={rows.length}
      onReset={filterUrl.reset}
      hasActiveFilters={filterUrl.hasActive}
      groups={[
        {
          id: hubPlaces ? 'type' : 'kind',
          label: 'Category',
          value: hubPlaces ? (kind === 'mountain' ? 'mountains' : kind) : kind,
          options: hubPlaces ? hubKindOptions() : POI_KIND_FILTER_OPTIONS,
          onChange: (id) => filterUrl.setFacet(hubPlaces ? 'type' : 'kind', id),
        },
        {
          id: 'state',
          label: 'State',
          value: state,
          options: stateOptions,
          onChange: (id) => filterUrl.setFacet('state', id),
        },
        ...(showRegion
          ? [
              {
                id: 'region',
                label: 'Region',
                value: region,
                options: [{ id: 'all', label: 'All regions' }, ...regionOptions.map(([id, label]) => ({ id, label }))],
                onChange: (id: string) => filterUrl.setFacet('region', id),
              },
            ]
          : []),
      ]}
    />
    <DataTable columns={columns} rows={shown} rowKey={(row) => row.id} empty="No places match." />
  </div>
  );
}