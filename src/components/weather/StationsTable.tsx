'use client';

import type { ReactNode } from 'react';
import { BrowseTable } from '@/components/ui/BrowseTable';
import type { DataColumn } from '@/components/ui/DataTable';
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
  return <span className={`whitespace-nowrap ${row.stale ? 'text-ink-3' : ''}`}>{content}</span>;
}

/** Where the reading itself can be checked: the NWS time series page, or the Observatory mesonet's own feed. */
function sourceOf(row: ExtremeStation): { label: string; full: string; href: string } {
  if (row.source === 'ASRC') {
    return { label: 'UAlbany ASRC', full: 'Atmospheric Sciences Research Center, University at Albany', href: row.sourceUrl ?? 'https://whiteface.asrc.albany.edu/' };
  }
  if (row.source === 'WEATHERLINK') {
    return { label: 'Saddleback', full: 'Saddleback Maine, public WeatherLink station', href: row.sourceUrl ?? 'https://www.saddlebackmaine.com/mountain-report/snow--weather' };
  }
  if (row.source === 'NYSM') {
    return {
      label: 'NY Mesonet',
      full: 'New York State Mesonet',
      href: `https://api.nysmesonet.org/data/dynserv/exportsite/csv/nysm/${encodeURIComponent(row.stationId.toLowerCase())}/latest`,
    };
  }
  if (row.source === 'MWO') {
    return {
      label: 'Observatory',
      full: 'Mount Washington Observatory Regional Mesonet',
      href: `https://xmountwashington.appspot.com/api/v2/stations/${encodeURIComponent(row.stationId)}/latest`,
    };
  }
  return {
    label: 'NWS',
    full: 'National Weather Service',
    href: `https://www.weather.gov/wrh/timeseries?site=${encodeURIComponent(row.stationId)}`,
  };
}

const TYPE_ORDER: Record<string, number> = { Summit: 0, Mountainside: 1, Airport: 2, 'Weather station': 3 };

const columns: DataColumn<ExtremeStation>[] = [
  {
    id: 'station',
    header: 'Station',
    sticky: true,
    sortValue: (row) => row.name,
    cell: (row) => {
      const { href } = sourceOf(row);
      // The shared table clips the first column to one line; station names are worth wrapping.
      return (
        <span className="block min-w-40 whitespace-normal">
          <a href={href} target="_blank" rel="noopener noreferrer" className={`font-bold underline ${row.stale ? 'text-ink-3' : ''}`}>
            {row.name}
          </a>
          <span className="block text-xs text-ink-2">
            {row.state} · {row.stationId}
          </span>
          {row.stale && row.ageMinutes != null ? (
            <span className="block text-xs text-ink-3">Last report {elapsed(row.ageMinutes)} ago</span>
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
    sortValue: (row) => row.elevationFt,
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
    sortValue: (row) => row.temperature,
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
    sortValue: (row) => row.windChill,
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
        { id: 'source', label: 'Source', value: (row) => sourceOf(row).label },
      ]}
      collapsed
    />
  );
}
