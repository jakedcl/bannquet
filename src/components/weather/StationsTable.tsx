'use client';

import Link from 'next/link';
import type { ReactNode } from 'react';
import { BrowseTable } from '@/components/ui/BrowseTable';
import type { DataColumn } from '@/components/ui/DataTable';
import { describeStation } from '@/lib/mountain-weather/conditions-stations';
import { elapsedText as elapsed, stationPagePath, stationSourceLink } from '@/lib/mountain-weather/station-links';
import type { ExtremeStation } from '@/lib/weather-extremes';

/** An old reading is shown, greyed out, so it is never mistaken for a current one. */
function dim(row: ExtremeStation, content: ReactNode): ReactNode {
  return <span className={`whitespace-nowrap ${row.stale ? 'text-ink-3' : ''}`}>{content}</span>;
}

const sourceOf = (row: ExtremeStation) => stationSourceLink(row);

/** Stations run by a ski resort (Saddleback, Mad River Glen, Killington, Sugarbush) share one filter; the Source column still names which. */
const isResortRun = (row: ExtremeStation) => row.source === 'WEATHERLINK' || row.source === 'AMBIENT' || row.source === 'RESORT';

const TYPE_ORDER: Record<string, number> = { Summit: 0, Mountainside: 1, Airport: 2, 'Weather station': 3, Camera: 4 };

const columns: DataColumn<ExtremeStation>[] = [
  {
    id: 'station',
    header: 'Station',
    sticky: true,
    sortValue: (row) => row.name,
    cell: (row) => {
      // The shared table clips the first column to one line; station names are worth wrapping.
      return (
        <span className="block min-w-40 whitespace-normal">
          <Link href={stationPagePath(row.stationId)} className={`font-bold underline ${row.stale ? 'text-ink-3' : ''}`}>
            {row.name}
          </Link>
          <span className="block text-xs text-ink-2">
            {row.state} · {row.stationId}
          </span>
          {row.stale && row.ageMinutes != null ? (
            <span className="block text-xs text-ink-3">Last report {elapsed(row.ageMinutes)} ago</span>
          ) : null}
          {row.observer ? (
            <span className="block text-xs text-ink-2">
              {row.ageMinutes == null ? 'Observer: no report yet, fills in when it reports' : 'Observer: a person reports once a day'}
            </span>
          ) : row.tag === 'Camera' ? (
            <span className="block text-xs text-ink-2">Camera only: no readings</span>
          ) : row.undated ? (
            <span className="block text-xs text-ink-2">The source gives no time for this reading</span>
          ) : null}
        </span>
      );
    },
  },
  {
    id: 'type',
    header: 'Type',
    sortValue: (row) => TYPE_ORDER[row.tag] ?? 9,
    cell: (row) => <span className="whitespace-nowrap">{row.tag}</span>,
  },
  {
    id: 'elevation',
    header: 'Elevation',
    shortHeader: 'Elev.',
    align: 'right',
    // A station with no listed elevation sorts below the ones that have one, not above them.
    sortValue: (row) => row.elevationFt ?? -1,
    cell: (row) => <span className="whitespace-nowrap">{row.elevationFt == null ? '—' : `${row.elevationFt.toLocaleString('en-US')} ft`}</span>,
  },
  {
    id: 'age',
    header: 'Age',
    align: 'right',
    sortValue: (row) => row.ageMinutes ?? 99999,
    cell: (row) => dim(row, row.ageMinutes == null ? '—' : elapsed(row.ageMinutes)),
  },
  {
    id: 'temp',
    header: 'Temp',
    align: 'right',
    sortValue: (row) => row.temperature ?? -999,
    cell: (row) => dim(row, row.temperature == null ? '—' : `${row.temperature}°F`),
  },
  {
    id: 'wind',
    header: 'Wind',
    align: 'right',
    sortValue: (row) => row.windSpeed ?? row.windGust ?? -1,
    cell: (row) =>
      dim(
        row,
        row.windSpeed == null
          ? row.windGust != null
            ? `gust ${row.windGust} mph`
            : '—'
          : row.windGust != null && row.windGust > row.windSpeed
            ? `${row.windSpeed} mph · gust ${row.windGust}`
            : `${row.windSpeed} mph`,
      ),
  },
  {
    id: 'snow',
    header: 'Snow depth',
    shortHeader: 'Snow',
    align: 'right',
    sortValue: (row) => row.snowDepthIn ?? -1,
    cell: (row) => dim(row, row.snowDepthIn == null ? '—' : `${row.snowDepthIn} in`),
  },
  {
    id: 'chill',
    header: 'Feels like (as reported)',
    shortHeader: 'Feels',
    align: 'right',
    sortValue: (row) => row.windChill ?? -999,
    cell: (row) => dim(row, row.windChill == null ? '—' : `${row.windChill}°F`),
  },
  {
    id: 'source',
    header: 'Source',
    sortValue: (row) => sourceOf(row).label,
    cell: (row) => {
      const { label, full, href } = sourceOf(row);
      return (
        <a href={href} target="_blank" rel="noopener noreferrer" title={full} className="whitespace-nowrap underline">
          {label}
        </a>
      );
    },
  },
];

/** Every station in one list: search it, filter by type or state, sort any column. */
export function StationsTable({ stations }: { stations: ExtremeStation[] }) {
  return (
    <BrowseTable
      rows={stations}
      columns={columns}
      rowKey={(row) => `${row.source ?? 'NWS'}-${row.stationId}`}
      empty="No stations reported."
      defaultSort={{ id: 'elevation', dir: 'desc' }}
      placeholder="Station, town, state or ID"
      searchText={(row) => `${row.name} ${row.state} ${row.stationId} ${row.tag} ${describeStation(row)}`}
      facets={[
        { id: 'type', label: 'Type', value: (row) => row.tag },
        { id: 'state', label: 'State', value: (row) => row.state },
        { id: 'source', label: 'Source', value: (row) => (isResortRun(row) ? 'Resort' : sourceOf(row).label) },
      ]}
      collapsed
    />
  );
}
