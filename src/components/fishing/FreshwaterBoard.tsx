'use client';

import { useMemo } from 'react';
import Link from 'next/link';
import { MapSpotLink } from '@/components/map/MapSpotLink';
import { DataTable, type DataColumn } from '@/components/ui/DataTable';
import { FishingProvenanceFootnote } from '@/components/fishing/FishingProvenance';
import { FLOW_VERDICT_NOTE } from '@/lib/fishing/data-provenance';
import type { FreshwaterSortToggle } from '@/lib/fishing/freshwater-filter-ui';
import { freshwaterDefaultSort } from '@/lib/fishing/freshwater-filter-ui';
import type { FreshwaterLayout, FreshwaterRow } from '@/lib/fishing/freshwater-rows';
import type { FieldState } from '@/lib/fishing/readings';

const DASH = '—';

export function FreshwaterBoard({
  rows,
  layout,
  total,
  serverFiltered = false,
  query = '',
  kind = 'all',
  onLoadMore,
  loadingMore = false,
  sortToggle = 'name',
}: {
  rows: FreshwaterRow[];
  layout: FreshwaterLayout;
  total?: number;
  serverFiltered?: boolean;
  query?: string;
  kind?: string;
  onLoadMore?: () => void;
  loadingMore?: boolean;
  sortToggle?: FreshwaterSortToggle;
}) {
  const activeQuery = query;
  const activeKind = kind;

  const shown = useMemo(() => rows, [rows]);

  const nameColumn = (header: string, linked: boolean): DataColumn<FreshwaterRow> => ({
    id: 'name',
    header,
    sticky: true,
    sortValue: (row) => row.name,
    cell: (row) => waterName(row, linked),
  });

  const columns: DataColumn<FreshwaterRow>[] = layout === 'summary'
    ? [
      nameColumn('Water', true),
      { id: 'state', header: 'State', sortValue: (row) => row.stateLabel, cell: (row) => row.stateLabel },
      { id: 'kind', header: 'Type', sortValue: (row) => row.kind, cell: (row) => row.kind },
      { id: 'county', header: 'County', sortValue: (row) => row.county, cell: (row) => line(row.county) },
      { id: 'town', header: 'Town', sortValue: (row) => row.town, cell: (row) => line(row.town) },
      { id: 'status', header: 'Status', sortValue: (row) => row.status, cell: (row) => line(row.status) },
      { id: 'stocking', header: 'Stocking', sortValue: (row) => row.stockingInfo, cell: (row) => line(row.stockingInfo) },
      { id: 'regs', header: 'Regs', sortValue: (row) => row.regsText, cell: (row) => regCell(row.regsText) },
      { id: 'source', header: 'Source', sortValue: (row) => row.sourceName, cell: sourceCell },
      { id: 'link', header: 'Link', sortValue: (row) => (row.href ? (row.external ? 'Site' : 'Page') : null), cell: linkCell },
    ]
    : layout === 'River'
      ? [
        nameColumn('River', true),
        { id: 'flow', header: 'Flow (cfs)', align: 'right', sortValue: (row) => row.flowSort, cell: (row) => reading(row.flowState, row.flow) },
        { id: 'temp', header: 'Water', sortValue: (row) => row.temp, cell: (row) => reading(row.tempState, row.temp) },
        { id: 'verdict', header: 'Flow vs typical', sortValue: (row) => row.verdict, cell: (row) => line(row.verdict) },
      ]
      : layout === 'Lake'
        ? [
          nameColumn('Water', true),
          { id: 'county', header: 'County', sortValue: (row) => row.county, cell: (row) => line(row.county) },
          { id: 'acres', header: 'Acres', align: 'right', sortValue: (row) => row.acres, cell: (row) => line(row.acres) },
          { id: 'species', header: 'Species', sortValue: (row) => row.species, cell: (row) => line(row.species) },
          { id: 'launch', header: 'Launch', sortValue: (row) => row.launch, cell: (row) => line(row.launch) },
          { id: 'note', header: 'Comments', sortValue: (row) => row.note, cell: (row) => line(row.note) },
        ]
        : [
          nameColumn('Water', true),
          { id: 'county', header: 'County', sortValue: (row) => row.county, cell: (row) => line(row.county) },
          { id: 'town', header: 'Town', sortValue: (row) => row.town, cell: (row) => line(row.town) },
          { id: 'when', header: 'When', sortValue: (row) => row.when, cell: (row) => line(row.when) },
          { id: 'species', header: 'Species', sortValue: (row) => row.species, cell: (row) => line(row.species) },
          { id: 'number', header: 'Number', align: 'right', sortValue: (row) => row.numberSort, cell: (row) => row.number || DASH },
        ];

  const more = serverFiltered && total != null && total > shown.length;
  const defaultSort = freshwaterDefaultSort(layout, sortToggle);

  return (
    <div className="space-y-4">
      <p className="text-sm">
        <Link href="/map/fishing" className="inline-flex min-h-10 items-center font-bold underline">
          Open fishing map
        </Link>
      </p>

      {serverFiltered && total != null ? (
        <p className="text-sm">
          {total.toLocaleString()} {total === 1 ? 'water matches' : 'waters match'} this filter.
        </p>
      ) : null}

      {layout === 'River' ? (
        <p className="text-caption text-ink-2">
          Flow and water temp: measured at USGS when shown as a number. {FLOW_VERDICT_NOTE}
        </p>
      ) : null}
      <DataTable
        rows={shown}
        columns={columns}
        rowKey={(row) => row.id}
        empty={activeQuery.trim() || activeKind !== 'all' ? 'Nothing matches.' : 'Nothing listed for this filter.'}
        defaultSort={defaultSort}
        collapsed
      />
      {layout === 'River' ? (
        <FishingProvenanceFootnote className="mt-2">
          River table columns do not include sensor timestamps; open the gauge page or USGS for as-of times.
        </FishingProvenanceFootnote>
      ) : null}
      {more && onLoadMore ? (
        <p className="text-sm">
          <button
            type="button"
            className="inline-flex min-h-11 items-center font-bold underline"
            disabled={loadingMore}
            onClick={onLoadMore}
          >
            {loadingMore ? 'Loading…' : `Load more (${shown.length} of ${total?.toLocaleString()})`}
          </button>
        </p>
      ) : null}
    </div>
  );
}

function line(value: string | null) {
  if (!value) return DASH;
  return <span className="block max-w-xs truncate" title={value}>{value}</span>;
}

function regCell(value: string | null) {
  if (!value) return DASH;
  return <span className="block max-w-sm truncate" title={value}>{value}</span>;
}

function reading(state: FieldState | null, value: string | null) {
  if (state === 'value' && value) return <span className="whitespace-nowrap">{value}</span>;
  return state === 'not-measured' ? 'Not measured' : 'No current reading';
}

function waterName(row: FreshwaterRow, linked: boolean) {
  const name = linked && row.href
    ? row.external
      ? <a href={row.href} target="_blank" rel="noopener noreferrer" className="font-bold underline" title={row.name}>{row.name}</a>
      : <Link href={row.href} className="font-bold underline" title={row.name}>{row.name}</Link>
    : <span className="font-bold" title={row.name}>{row.name}</span>;
  const mapIcon = linked ? <MapSpotLink map="fishing" lat={row.lat} lng={row.lon} label={row.name} /> : null;
  if (!linked || !row.usgsHref) {
    return mapIcon ? <span className="inline-flex max-w-full items-center gap-2">{name}{mapIcon}</span> : name;
  }
  return (
    <span className="inline-flex max-w-full items-baseline gap-2">
      {name}
      {mapIcon}
      <a href={row.usgsHref} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-10 shrink-0 items-center whitespace-nowrap text-sm underline">USGS</a>
    </span>
  );
}

function sourceCell(row: FreshwaterRow) {
  if (!row.sourceHref || !row.sourceName) return DASH;
  return (
    <a href={row.sourceHref} target="_blank" rel="noopener noreferrer" className="underline" title={row.sourceName}>
      {row.sourceName}
    </a>
  );
}

function linkCell(row: FreshwaterRow) {
  if (row.photoHref) {
    return (
      <span className="whitespace-nowrap">
        <a href={row.photoHref} target="_blank" rel="noopener noreferrer" className="underline">Photo</a>
        {row.href ? ' · ' : null}
        {row.href ? (row.external
          ? <a href={row.href} target="_blank" rel="noopener noreferrer" className="underline">Site</a>
          : <Link href={row.href} className="underline">Page</Link>) : null}
      </span>
    );
  }
  if (!row.href) return DASH;
  const label = row.external ? 'Site' : 'Page';
  return row.external
    ? <a href={row.href} target="_blank" rel="noopener noreferrer" className="underline" title={row.href}>{label}</a>
    : <Link href={row.href} className="underline">{label}</Link>;
}