'use client';

import Link from 'next/link';
import { BrowseTable } from '@/components/ui/BrowseTable';
import type { DataColumn } from '@/components/ui/DataTable';
import { ACTIVITY_META, isActivity } from '@/lib/activities';
import { formatFeetGain, formatMiles } from '@/lib/gpx';
import { formatTripDate } from '@/lib/utils';
import type { CommunityRouteRow } from '@/lib/community-lists';

function activityLabel(activity: string): string | null {
  return isActivity(activity) ? ACTIVITY_META[activity].label : activity;
}

export function RoutesTable({ rows }: { rows: CommunityRouteRow[] }) {
  const columns: DataColumn<CommunityRouteRow>[] = [
    {
      id: 'name',
      header: 'Route',
      sticky: true,
      sortValue: (row) => row.name,
      cell: (row) => <Link href={`/routes/${row.id}`} className="font-bold underline">{row.name}</Link>,
    },
    {
      id: 'who',
      header: 'Member',
      sortValue: (row) => row.who,
      cell: (row) => (row.handle
        ? <Link href={`/user/${row.handle}`} className="underline">{row.who}</Link>
        : row.who),
    },
    {
      id: 'date',
      header: 'Date',
      sortValue: (row) => row.date,
      cell: (row) => formatTripDate(row.date),
    },
    {
      id: 'distance',
      header: 'Distance',
      align: 'right',
      sortValue: (row) => row.distanceM,
      cell: (row) => (row.distanceM != null ? formatMiles(row.distanceM) : '—'),
    },
    {
      id: 'gain',
      header: 'Gain',
      align: 'right',
      sortValue: (row) => row.elevGainM,
      cell: (row) => (row.elevGainM != null ? formatFeetGain(row.elevGainM) : '—'),
    },
    {
      id: 'map',
      header: '',
      sortValue: () => null,
      cell: (row) => (
        <Link href={`/map/community?track=${row.id}`} className="text-sm font-bold underline whitespace-nowrap">
          Open on map
        </Link>
      ),
    },
  ];

  return (
    <BrowseTable
      rows={rows}
      columns={columns}
      rowKey={(row) => row.id}
      empty="No routes yet."
      defaultSort={{ id: 'date', dir: 'desc' }}
      placeholder="Route or member"
      searchText={(row) => `${row.name} ${row.who} ${row.handle ?? ''} ${activityLabel(row.activity) ?? ''}`}
      facets={[{
        id: 'activity',
        label: 'Activity',
        value: (row) => activityLabel(row.activity),
      }]}
      hideEmptyColumns
    />
  );
}