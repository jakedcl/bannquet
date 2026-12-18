'use client';

import { useMemo } from 'react';
import Link from 'next/link';
import { UnifiedFilterBar } from '@/components/catalog/UnifiedFilterBar';
import { useFilterUrl } from '@/components/catalog/useFilterUrl';
import { DataTable, type DataColumn } from '@/components/ui/DataTable';
import { Tag } from '@/components/hub/Button';
import { MapSpotLink } from '@/components/map/MapSpotLink';
import { PeakCheck } from '@/components/peaks/PeakCheck';
import { formatHikedBy } from '@/components/peaks/PeaksTable';
import { NearestStationLink } from '@/components/nearest/NearestStationLink';
import type { NearestStationMatch } from '@/lib/catalog/nearest-station';
import type { MountainBrowseRow } from '@/lib/mountains-browse';
import { MtnForecastListNote } from '@/components/mountain-weather/MtnForecastListNote';
import { MOUNTAIN_TYPE_FILTER_OPTIONS, matchesMountainBrowseType } from '@/lib/mountains-browse-type';

export type MountainsListFilterOption = { id: string; label: string };

export type MountainTableRow = MountainBrowseRow & {
  hikedBy: number;
  mine: number;
  /** Primary peak slug for the You column when the mountain has exactly one list peak. */
  primaryPeakSlug: string | null;
  nearestWeather: NearestStationMatch | null;
};

const STATE_ORDER = ['ny', 'nh', 'vt', 'me'];

export function MountainsTable({
  rows,
  initialState,
  initialList,
  initialType,
  canMark,
  signedIn,
  listOptions,
  peaksByList,
}: {
  rows: MountainTableRow[];
  initialState: string;
  initialList: string;
  initialType: string;
  canMark: boolean;
  signedIn: boolean;
  listOptions: MountainsListFilterOption[];
  peaksByList: Record<string, string[]>;
}) {
  const peaksByListMap = useMemo(
    () => new Map(Object.entries(peaksByList).map(([id, slugs]) => [id, new Set(slugs)] as const)),
    [peaksByList],
  );
  const filterUrl = useFilterUrl({
    keys: ['q', 'state', 'list', 'type'],
    preserve: ['view'],
    defaults: { state: initialState, list: initialList, type: initialType },
  });
  const query = filterUrl.q;
  const state = filterUrl.picked.state ?? initialState;
  const list = filterUrl.picked.list ?? initialList;
  const type = filterUrl.picked.type ?? initialType;

  const stateOptions = useMemo(() => {
    const found = new Set(rows.map((row) => row.state));
    return [
      { id: 'all', label: 'All states' },
      ...STATE_ORDER.filter((code) => found.has(code)).map((code) => ({
        id: code,
        label: code.toUpperCase(),
      })),
      ...[...found].filter((code) => !STATE_ORDER.includes(code)).sort().map((code) => ({
        id: code,
        label: code.toUpperCase(),
      })),
    ];
  }, [rows]);

  const shown = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return rows.filter((row) => {
      if (needle && !row.name.toLowerCase().includes(needle) && !row.sectionTitle?.toLowerCase().includes(needle)) {
        return false;
      }
      if (state !== 'all' && row.state !== state) return false;
      if (list !== 'all') {
        const slugs = peaksByListMap.get(list);
        if (!slugs || !row.peakSlugs.some((slug) => slugs.has(slug))) return false;
      }
      if (!matchesMountainBrowseType(row, type)) return false;
      return true;
    });
  }, [rows, query, state, list, type]);

  const columns: DataColumn<MountainTableRow>[] = [
    {
      id: 'name',
      header: 'Mountain',
      sticky: true,
      sortValue: (row) => row.name,
      cell: (row) => (
        <span className="flex min-w-0 flex-col gap-1">
          <span className="flex items-center gap-2 whitespace-normal">
            <Link href={row.detailHref} className="min-w-0 font-bold leading-tight underline">
              {row.name}
            </Link>
            <span className="shrink-0">
              <MapSpotLink map="backcountry" lat={row.lat} lng={row.lng} label={row.name} zoom={11} />
            </span>
          </span>
          {row.placeHref && row.placeHref !== row.detailHref ? (
            <span className="flex min-w-0 flex-col gap-0.5">
              <Link href={row.placeHref} className="text-meta font-bold underline">
                Open forecast dashboard
              </Link>
              <MtnForecastListNote placeId={row.id} />
            </span>
          ) : row.placeHref ? (
            <MtnForecastListNote placeId={row.id} className="text-meta text-ink-2" />
          ) : null}
          <NearestStationLink match={row.nearestWeather} className="text-meta text-ink-2" />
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
      sortValue: (row) => row.sectionTitle ?? '',
      cell: (row) => row.sectionTitle ?? '—',
    },
    {
      id: 'elevation',
      header: 'Elevation',
      shortHeader: 'Elev',
      align: 'right',
      numeric: true,
      sortValue: (row) => row.elevationFt ?? -1,
      cell: (row) => (
        row.elevationFt == null ? '—' : (
          <>
            <span className="md:hidden">{`${(row.elevationFt / 1000).toFixed(1)}k`}</span>
            <span className="hidden md:inline">{`${row.elevationFt.toLocaleString('en-US')} ft`}</span>
          </>
        )
      ),
    },
    {
      id: 'lists',
      header: 'Lists',
      sortValue: (row) => row.lists.join(', '),
      cell: (row) => (
        row.lists.length ? (
          <span className="flex flex-wrap gap-1">
            {row.lists.map((label) => (
              <Tag key={label} kind="green">{label}</Tag>
            ))}
          </span>
        ) : '—'
      ),
    },
    {
      id: 'hikedBy',
      header: 'Hiked by',
      shortHeader: 'Crew',
      align: 'right',
      numeric: true,
      sortValue: (row) => row.hikedBy,
      cell: (row) => formatHikedBy(row.hikedBy),
    },
    ...(signedIn
      ? [{
          id: 'you',
          header: 'You',
          sortValue: (row: MountainTableRow) => row.mine,
          cell: (row: MountainTableRow) => {
            if (!row.primaryPeakSlug) return '—';
            return canMark ? (
              <PeakCheck peakSlug={row.primaryPeakSlug} count={row.mine} />
            ) : (
              <span>{row.mine > 1 ? `✓ ×${row.mine}` : row.mine ? '✓' : '—'}</span>
            );
          },
        } satisfies DataColumn<MountainTableRow>]
      : []),
  ];

  const filtered = query.trim() || state !== 'all' || list !== 'all' || type !== 'all';

  return (
    <div className="table-stack">
      <UnifiedFilterBar
        query={query}
        onQueryChange={filterUrl.setQuery}
        searchPlaceholder="Mountain or region"
        shown={shown.length}
        total={rows.length}
        countLabel={(shownCount, total) =>
          `${shownCount.toLocaleString('en-US')} ${shownCount === 1 ? 'mountain' : 'mountains'}${total != null && total !== shownCount ? ` of ${total.toLocaleString('en-US')}` : ''}`
        }
        groups={[
          {
            id: 'state',
            label: 'State',
            value: state,
            options: stateOptions,
            onChange: (id) => filterUrl.setFacet('state', id),
          },
          {
            id: 'list',
            label: 'List',
            value: list,
            options: listOptions,
            onChange: (id) => filterUrl.setFacet('list', id),
          },
          {
            id: 'type',
            label: 'Type',
            value: type,
            options: MOUNTAIN_TYPE_FILTER_OPTIONS,
            onChange: (id) => filterUrl.setFacet('type', id),
          },
        ]}
        hasActiveFilters={filterUrl.hasActive}
        onReset={filterUrl.reset}
      />
      <DataTable
        rows={shown}
        columns={columns}
        rowKey={(row) => row.id}
        empty={rows.length === 0 ? 'No mountains yet.' : filtered ? 'Nothing matches.' : 'No mountains match.'}
        defaultSort={{ id: 'name', dir: 'asc' }}
      />
    </div>
  );
}