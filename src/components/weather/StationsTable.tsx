'use client';

import { BrowseTable } from '@/components/ui/BrowseTable';
import { DataTable, type DataColumn } from '@/components/ui/DataTable';
import { describeStation } from '@/lib/mountain-weather/conditions-stations';
import type { ExtremeStation } from '@/lib/weather-extremes';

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
          <strong>{row.name}</strong>
          <span className="block text-xs text-ink-2">
            {[row.state, describeStation(row).split(' · ')[1]].filter(Boolean).join(' · ')} · {row.stationId}
          </span>
        </span>
      ),
    },
    {
      id: 'age',
      header: 'Age',
      align: 'right',
      sortValue: (row) => row.ageMinutes ?? 99999,
      cell: (row) => (row.ageMinutes == null ? '—' : `${row.ageMinutes} min`),
    },
    {
      id: 'temp',
      header: 'Temp',
      align: 'right',
      sortValue: (row) => row.temperature ?? -999,
      cell: (row) => (row.temperature == null ? '—' : `${row.temperature}°F`),
    },
    {
      id: 'wind',
      header: 'Wind',
      align: 'right',
      sortValue: (row) => row.windSpeed ?? row.windGust ?? -1,
      cell: (row) =>
        row.windSpeed == null
          ? row.windGust != null
            ? `gust ${row.windGust} mph`
            : '—'
          : row.windGust != null && row.windGust > row.windSpeed
            ? `${row.windSpeed} mph · gust ${row.windGust}`
            : `${row.windSpeed} mph`,
    },
    {
      id: 'chill',
      header: 'Feels like',
      align: 'right',
      sortValue: (row) => row.windChill ?? -999,
      cell: (row) => (row.windChill == null ? '—' : `${row.windChill}°F`),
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
