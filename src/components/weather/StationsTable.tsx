'use client';

import Link from 'next/link';
import { useMemo, type ReactNode } from 'react';
import { BrowseTable } from '@/components/ui/BrowseTable';
import type { DataColumn } from '@/components/ui/DataTable';
import { EXTRA_COLUMNS, formatColumnValue, type ColumnId } from '@/lib/mountain-weather/station-columns';
import { elapsedText as elapsed, stationPagePath, stationSourceLink } from '@/lib/mountain-weather/station-links';
import { LiveAge } from '@/components/weather/LiveAge';
import type { ExtremeStation } from '@/lib/weather-extremes';
import { stationSearchText } from './station-search';
import { MapSpotLink } from '@/components/map/MapSpotLink';
import { spotMapFor } from '@/lib/maps/map-spot';
import { stationKind, stationWhere } from '@/lib/mountain-weather/station-kinds';

/** An old reading is shown, greyed out, so it is never mistaken for a current one. */
function dim(row: ExtremeStation, content: ReactNode): ReactNode {
  return <span className={`whitespace-nowrap ${row.stale ? 'text-ink-3' : ''}`}>{content}</span>;
}

const UNVERIFIED_NAMES = { temperature: 'temperature', windSpeed: 'wind', windGust: 'gust', windChill: 'feels-like' } as const;

const sourceOf = (row: ExtremeStation) => stationSourceLink(row);

/** Stations run by a ski resort (Saddleback, Mad River Glen, Killington, Sugarbush) share one filter; the Source column still names which. */
const isResortRun = (row: ExtremeStation) => row.source === 'WEATHERLINK' || row.source === 'AMBIENT' || row.source === 'RESORT';

const TYPE_ORDER: Record<string, number> = { Summit: 0, Mountainside: 1, Airport: 2, 'Weather station': 3, Road: 4 };

/**
 * A plain number from a station, or a dash when it sent none. A number from an earlier report than the row's (so its own
 * age differs) says how old it is, since the Age column is the newest data's.
 */
const plain = (row: ExtremeStation, value: number | null | undefined, key?: 'temperature' | 'windSpeed' | 'windGust') => {
  const own = key ? row.fieldAgeMinutes?.[key] : undefined;
  if (value == null || own == null) return dim(row, value == null ? '—' : String(value));
  return dim(
    row,
    <>
      {value} <span className="text-xs text-ink-3">{elapsed(own)} ago</span>
    </>,
  );
};

const right = { align: 'right' as const };

type SiteCameras = Record<string, { id: string; name: string }>;
type Spots = Record<string, { lat: number; lng: number }>;

const stationColumn = (siteCameras: SiteCameras, spots: Spots): DataColumn<ExtremeStation> => ({
  id: 'station',
  header: 'Station',
  sticky: true,
  sortValue: (row) => row.name,
  cell: (row) => (
    // The shared table clips the first column to one line; station names are worth wrapping.
    <span className="block min-w-40 whitespace-normal">
      <Link href={stationPagePath(row.stationId)} className={`font-bold underline ${row.stale ? 'text-ink-3' : ''}`}>
        {row.name}
      </Link>
      <MapSpotLink map={spotMapFor(stationWhere(row))} lat={spots[row.stationId]?.lat} lng={spots[row.stationId]?.lng} label={row.name} className="ml-1.5" />
      <span className="block text-xs text-ink-2">
        {row.state} · {row.stationId}
      </span>
      {row.fromStore && row.ageMinutes != null ? (
        <span className="block text-xs font-bold text-ink-3">
          Last saved reading · <LiveAge observedAt={row.observedAt} ageMinutes={row.ageMinutes} kind="elapsed" /> ago · {row.fromStoreReason ?? 'not live'}
        </span>
      ) : row.stale && row.ageMinutes != null ? (
        <span className="block text-xs text-ink-3">
          Last report <LiveAge observedAt={row.observedAt} ageMinutes={row.ageMinutes} kind="elapsed" /> ago
        </span>
      ) : null}
      {row.unverified && row.unverified.length > 0 ? (
        <span className="block text-xs font-bold text-ink-3">
          The source&rsquo;s quality control doubts the {row.unverified.map((k) => UNVERIFIED_NAMES[k]).join(' and ')}; it is not in the headline numbers.
        </span>
      ) : null}
      {siteCameras[row.stationId.toUpperCase()] ? (
        <Link href={`/weather/webcams/${encodeURIComponent(siteCameras[row.stationId.toUpperCase()].id)}`} className="block text-xs font-bold underline">
          Camera at this station
        </Link>
      ) : null}
      {row.observer ? (
        <span className="block text-xs text-ink-2">
          {row.ageMinutes == null ? 'Observer: no report yet, fills in when it reports' : 'Observer: a person reports once a day'}
        </span>
      ) : row.undated ? (
        <span className="block text-xs text-ink-2">The source gives no time for this reading</span>
      ) : null}
    </span>
  ),
});

/** Who and where a station is, then its age; the measurements follow, most-reported first. */
const leadingColumns = (siteCameras: SiteCameras, spots: Spots): DataColumn<ExtremeStation>[] => [
  stationColumn(siteCameras, spots),
  {
    id: 'type',
    header: 'Kind',
    sortValue: (row) => TYPE_ORDER[row.tag] ?? 9,
    cell: (row) => <span className="whitespace-nowrap">{stationKind(row)}</span>,
  },
  {
    id: 'source',
    header: 'Source',
    sortValue: (row) => sourceOf(row).label,
    cell: (row) => {
      const { label, full, href } = sourceOf(row);
      return (
        <span className="whitespace-nowrap">
          <a href={href} target="_blank" rel="noopener noreferrer" title={full} className="underline">
            {label}
          </a>
          {row.sourceAlso ? (
            <>
              {' + '}
              <a href={row.sourceAlso.href} target="_blank" rel="noopener noreferrer" title="NOAA NOHRSC snow depth table" className="underline">
                {row.sourceAlso.label}
              </a>
            </>
          ) : null}
        </span>
      );
    },
  },
  {
    id: 'elevation',
    header: 'Elevation (ft)',
    shortHeader: 'Elev.',
    ...right,
    sortValue: (row) => row.elevationFt,
    cell: (row) => <span className="whitespace-nowrap">{row.elevationFt == null ? '—' : row.elevationFt.toLocaleString('en-US')}</span>,
  },
  {
    id: 'age',
    header: 'Age',
    ...right,
    sortValue: (row) => row.ageMinutes ?? null,
    cell: (row) => dim(row, row.ageMinutes == null ? '—' : <LiveAge observedAt={row.observedAt} ageMinutes={row.ageMinutes} kind="elapsed" />),
  },
];

/** The columns with their own fields on a station row. */
const OWN: Record<string, DataColumn<ExtremeStation>> = {
  temp: {
    id: 'temp',
    header: 'Temp (°F)',
    shortHeader: 'Temp',
    ...right,
    hint: 'Air temperature right now.',
    sortValue: (row) => row.temperature ?? null,
    cell: (row) => plain(row, row.temperature, 'temperature'),
  },
  wind: {
    id: 'wind',
    header: 'Wind (mph)',
    shortHeader: 'Wind',
    ...right,
    hint: 'Sustained wind speed.',
    sortValue: (row) => row.windSpeed ?? null,
    cell: (row) => plain(row, row.windSpeed, 'windSpeed'),
  },
  gust: {
    id: 'gust',
    header: 'Gust (mph)',
    shortHeader: 'Gust',
    ...right,
    hint: 'The strongest gust in the latest reporting interval. A day’s strongest gust is on the station page.',
    sortValue: (row) => row.windGust ?? null,
    cell: (row) => plain(row, row.windGust, 'windGust'),
  },
  pavement: {
    id: 'pavement',
    header: 'Pavement temp (°F)',
    shortHeader: 'Pavement',
    ...right,
    hint: 'The temperature of the road surface, from a sensor in the pavement. Only the state road weather stations (VTrans, NHDOT, MaineDOT) have one.',
    sortValue: (row) => row.road?.pavementTempF ?? null,
    cell: (row) => plain(row, row.road?.pavementTempF == null ? null : Math.round(row.road.pavementTempF)),
  },
  roadCondition: {
    id: 'roadCondition',
    header: 'Road surface',
    ...{ align: 'left' as const },
    hint: 'The state’s own word for the road surface (dry, wet, snow...), from the road weather station. Blank when the station does not say.',
    sortValue: (row) => row.road?.condition ?? null,
    cell: (row) => dim(row, row.road?.condition ?? '—'),
  },
  subsurface: {
    id: 'subsurface',
    header: 'Under pavement (°F)',
    shortHeader: 'Under',
    ...right,
    hint: 'The temperature of the ground just under the road, from the road weather station. It shows whether the road base is frozen.',
    sortValue: (row) => row.road?.subsurfaceTempF ?? null,
    cell: (row) => plain(row, row.road?.subsurfaceTempF == null ? null : Math.round(row.road.subsurfaceTempF)),
  },
  snow: {
    id: 'snow',
    header: 'Snow depth (in)',
    shortHeader: 'Snow',
    ...right,
    hint: 'Snow on the ground. Sensor stations read it live; observers measure by hand once a day (see Age).',
    sortValue: (row) => row.snowDepthIn ?? null,
    cell: (row) => (row.snowDepthIn != null && row.snowDepthIn > 0 && row.snowDepthIn < 0.1 ? dim(row, 'Trace') : plain(row, row.snowDepthIn)),
  },
  chill: {
    id: 'chill',
    header: 'Feels like (°F)',
    shortHeader: 'Feels',
    ...right,
    hint: 'Only the feels-like a station reports itself (its wind chill or heat index). Never calculated here; blank when a station does not send one.',
    sortValue: (row) => row.windChill ?? null,
    cell: (row) => plain(row, row.windChill),
  },
};

const extra = (id: ColumnId): DataColumn<ExtremeStation> => {
  const def = EXTRA_COLUMNS.find((c) => c.id === id)!;
  return {
    id,
    header: def.header,
    shortHeader: def.shortHeader,
    ...right,
    hint: def.note,
    sortValue: (row) => row.columns?.[id] ?? null,
    cell: (row) => dim(row, formatColumnValue(id, row.columns?.[id])),
  };
};

/**
 * Fixed order, from the measurement most stations send to the ones only a few do. Counts from the live data on
 * 2026-11-30 (about 147 rows, before road stations): temperature 100, wind 89, humidity 88, direction 87, gust 78, pressure 58, precipitation 46,
 * snow depth 40, solar 39, then feels-like, dew point and soil at 37, high and low 25, wind lull 22, visibility 21,
 * snowfall 21, sea-level pressure 16, precipitation last hour 12. The state road stations (about 110) add pavement temperature, road surface and temperature under the pavement, placed after wind because about 110 stations send them. Kept fixed so columns never jump around.
 */
const MEASUREMENT_ORDER: Array<keyof typeof OWN | ColumnId> = [
  'temp', 'wind', 'pavement', 'roadCondition', 'subsurface', 'humidity', 'windDir', 'gust', 'pressure', 'precipDay', 'snow', 'solar',
  'chill', 'dewPoint', 'soilTemp', 'soilMoisture', 'highDay', 'lowDay', 'windLull', 'visibility', 'snowfallDay',
  'pressureSeaLevel', 'precipHour',
];

const columnsFor = (siteCameras: SiteCameras, spots: Spots): DataColumn<ExtremeStation>[] => [
  ...leadingColumns(siteCameras, spots),
  ...MEASUREMENT_ORDER.map((id) => OWN[id as string] ?? extra(id as ColumnId)),
];

/** Every station in one list: search it, filter by type or state, sort any column. A column with nothing in it for the stations shown is hidden. */
export function StationsTable({ stations, siteCameras = {}, spots = {}, initialKind }: { stations: ExtremeStation[]; siteCameras?: SiteCameras; spots?: Spots; initialKind?: string }) {
  const columns = useMemo(() => columnsFor(siteCameras, spots), [siteCameras, spots]);
  return (
    <BrowseTable
      rows={stations}
      columns={columns}
      rowKey={(row) => `${row.source ?? 'NWS'}-${row.stationId}`}
      empty="No stations reported."
      defaultSort={{ id: 'elevation', dir: 'desc' }}
      placeholder="Station, town, state or ID"
      searchText={stationSearchText}
      facets={[
        { id: 'where', label: 'Where', value: stationWhere },
        { id: 'type', label: 'Kind', value: stationKind },
        { id: 'state', label: 'State', value: (row) => row.state },
        { id: 'source', label: 'Source', value: (row) => (isResortRun(row) ? 'Resort' : sourceOf(row).label) },
      ]}
      hideEmptyColumns
      initialPicked={initialKind ? { type: initialKind } : undefined}
      urlSync
      urlPreserve={['kind']}
    />
  );
}
