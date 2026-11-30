'use client';

import type { ReactNode } from 'react';
import { BrowseTable } from '@/components/ui/BrowseTable';
import { DataTable, type DataColumn } from '@/components/ui/DataTable';
import { describeStation } from '@/lib/mountain-weather/conditions-stations';
import type { ExtremeStation } from '@/lib/weather-extremes';

/** "24 min", "2 h 24 min", "1 d 3 h". */
function elapsed(minutes: number): string {
  if (minutes < 60) return `${minutes} min`;
  if (minutes < 24 * 60) return `${Math.floor(minutes / 60)} h ${minutes % 60} min`;
  return `${Math.floor(minutes / 1440)} d ${Math.floor((minutes % 1440) / 60)} h`;
}

/** An old reading is shown, greyed out, so it is never mistaken for a current one. */
function dim(row: ExtremeStation, content: ReactNode): ReactNode {
  return row.stale ? <span className="text-ink-3">{content}</span> : content;
}

function columns(): DataColumn<ExtremeStation>[] {
  return [
    {
      id: 'station',
      header: 'Station',
      sticky: true,
      sortValue: (row) => row.name,
      cell: (row) => (
        // The shared table clips the first column to one line; station names and their
        // details are worth wrapping, so this cell opts back in.
        <span className="block whitespace-normal md:whitespace-nowrap">
          <strong className={row.stale ? 'text-ink-3' : undefined}>{row.name}</strong>
          <span className="block text-xs text-ink-2">
            {[row.state, describeStation(row).split(' · ')[1]].filter(Boolean).join(' · ')} · {row.stationId}
          </span>
          {row.stale && row.ageMinutes != null ? (
            <span className="block text-xs text-ink-3">Last report {elapsed(row.ageMinutes)} ago</span>
          ) : null}
        </span>
      ),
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
      id: 'chill',
      header: 'Feels like',
      align: 'right',
      sortValue: (row) => row.windChill ?? -999,
      cell: (row) => dim(row, row.windChill == null ? '—' : `${row.windChill}°F`),
    },
  ];
}

/** A short list, no search: the summit stations. */
export function SummitStationsTable({ stations }: { stations: ExtremeStation[] }) {
  return (
    <DataTable
      rows={stations}
      columns={columns()}
      rowKey={(row) => row.stationId}
      empty="No summit station reported."
      defaultSort={{ id: 'station', dir: 'asc' }}
    />
  );
}

/** Towns, airports and valley stations: searchable, filterable by state. */
export function TownStationsTable({ stations }: { stations: ExtremeStation[] }) {
  return (
    <BrowseTable
      rows={stations}
      columns={columns()}
      rowKey={(row) => row.stationId}
      empty="No stations reported."
      defaultSort={{ id: 'station', dir: 'asc' }}
      placeholder="Town, state or station ID"
      searchText={(row) => `${row.name} ${row.state} ${row.stationId}`}
      facets={[{ id: 'state', label: 'State', value: (row) => row.state }]}
      collapsed
    />
  );
}
