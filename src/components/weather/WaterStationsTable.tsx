'use client';

import Link from 'next/link';
import { BrowseTable } from '@/components/ui/BrowseTable';
import type { DataColumn } from '@/components/ui/DataTable';
import { CameraThumbPlaceholder, CameraThumbStill } from '@/components/weather/CameraThumbStill';
import { LiveAge } from '@/components/weather/LiveAge';
import { MapSpotLink } from '@/components/map/MapSpotLink';
import { spotMapFor, type SpotMap } from '@/lib/maps/map-spot';
import type { AllStationRow, CameraStationRow, RiverStationRow, TideStationRow } from '@/lib/mountain-weather/water-stations';

const STATE_CODES: Record<string, string> = {
  connecticut: 'CT',
  delaware: 'DE',
  maine: 'ME',
  maryland: 'MD',
  massachusetts: 'MA',
  'new hampshire': 'NH',
  'new jersey': 'NJ',
  'new york': 'NY',
  pennsylvania: 'PA',
  'rhode island': 'RI',
  vermont: 'VT',
};

function stateCode(state: string | null | undefined): string | null {
  if (!state) return null;
  const trimmed = state.trim();
  if (!trimmed) return null;
  if (/^[A-Z]{2}$/.test(trimmed)) return trimmed;
  return STATE_CODES[trimmed.toLowerCase()] ?? trimmed;
}

const right = { align: 'right' as const };
const dash = (value: string | null) => <span className="whitespace-nowrap">{value ?? '—'}</span>;

function nameCell(
  row: { name: string; href: string },
  sub: string,
  spot?: { map: SpotMap; lat: number | null; lng: number | null },
) {
  return (
    <span className="block min-w-40 whitespace-normal">
      <Link href={row.href} className="font-bold underline">
        {row.name}
      </Link>
      {spot ? <MapSpotLink map={spot.map} lat={spot.lat} lng={spot.lng} label={row.name} className="ml-1.5" /> : null}
      <span className="block text-xs text-ink-2">{sub}</span>
    </span>
  );
}

function sourceCell(label: string, href: string, full: string) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" title={full} className="whitespace-nowrap underline">
      {label}
    </a>
  );
}

const ageCell = (row: { ageMinutes: number | null; observedAt: string | null }) =>
  row.ageMinutes == null ? <span>—</span> : <LiveAge observedAt={row.observedAt} ageMinutes={row.ageMinutes} kind="elapsed" />;

const riverColumns: DataColumn<RiverStationRow>[] = [
  {
    id: 'station',
    header: 'Station',
    sticky: true,
    sortValue: (r) => r.name,
    cell: (r) => nameCell(r, `${stateCode(r.state) ?? ''} · USGS ${r.stationId}`, { map: 'fishing', lat: r.lat, lng: r.lon }),
  },
  { id: 'region', header: 'Region', sortValue: (r) => r.region, cell: (r) => <span className="whitespace-nowrap">{r.region}</span> },
  { id: 'flow', header: 'Flow', ...right, hint: 'Discharge the gauge reports, in cubic feet per second.', sortValue: (r) => Number.parseFloat((r.flow ?? '').replace(/,/g, '')) || null, cell: (r) => dash(r.flow) },
  { id: 'height', header: 'Height', ...right, hint: 'Gauge height the station reports.', sortValue: (r) => Number.parseFloat(r.height ?? '') || null, cell: (r) => dash(r.height) },
  { id: 'temp', header: 'Water temp', shortHeader: 'Temp', ...right, hint: 'Only gauges with a temperature sensor have one.', sortValue: (r) => Number.parseFloat(r.temp ?? '') || null, cell: (r) => dash(r.temp) },
  { id: 'age', header: 'Age', ...right, sortValue: (r) => r.ageMinutes, cell: ageCell },
];

const tideColumns: DataColumn<TideStationRow>[] = [
  { id: 'station', header: 'Station', sticky: true, sortValue: (r) => r.name, cell: (r) => nameCell(r, `${r.state} · NOAA ${r.stationId}`, { map: 'fishing', lat: r.lat, lng: r.lon }) },
  { id: 'source', header: 'Source', sortValue: () => 'NOAA', cell: (r) => sourceCell('NOAA', r.sourceHref, 'NOAA Tides and Currents (CO-OPS)') },
  { id: 'instruments', header: 'Measures', sortValue: (r) => r.instruments.length, cell: (r) => <span>{r.instruments.join(', ')}</span> },
];

const allColumns: DataColumn<AllStationRow>[] = [
  { id: 'station', header: 'Station', sticky: true, sortValue: (r) => r.name, cell: (r) => nameCell(r, r.where, { map: spotMapFor(r.where), lat: r.lat, lng: r.lng }) },
  { id: 'kind', header: 'Kind', sortValue: (r) => r.kind, cell: (r) => <span className="whitespace-nowrap">{r.kind}</span> },
  { id: 'main', header: 'Main reading', sortValue: (r) => r.main, cell: (r) => <span className="whitespace-nowrap">{r.main}</span> },
  { id: 'age', header: 'Age', ...right, sortValue: (r) => r.ageMinutes, cell: ageCell },
  { id: 'source', header: 'Source', sortValue: (r) => r.sourceLabel, cell: (r) => sourceCell(r.sourceLabel, r.sourceHref, r.sourceLabel) },
];

export function RiverStationsTable({ rows }: { rows: RiverStationRow[] }) {
  return (
    <BrowseTable
      rows={rows}
      columns={riverColumns}
      rowKey={(r) => r.stationId}
      empty="No river gauges reported."
      defaultSort={{ id: 'station', dir: 'asc' }}
      placeholder="Gauge, river or site number"
      searchText={(r) => `${r.name} ${r.stationId} ${r.region} ${r.state ?? ''} ${stateCode(r.state) ?? ''}`}
      facets={[{ id: 'state', label: 'State', value: (r) => stateCode(r.state) }]}
      urlSync
      urlPreserve={['kind']}
    />
  );
}

export function TideStationsTable({ rows }: { rows: TideStationRow[] }) {
  return (
    <BrowseTable
      rows={rows}
      columns={tideColumns}
      rowKey={(r) => r.stationId}
      empty="No tide stations."
      defaultSort={{ id: 'station', dir: 'asc' }}
      placeholder="Tide station, town or ID"
      searchText={(r) => `${r.name} ${r.stationId} ${r.state} ${stateCode(r.state) ?? ''}`}
      facets={[{ id: 'state', label: 'State', value: (r) => stateCode(r.state) }]}
      urlSync
      urlPreserve={['kind']}
    />
  );
}

export function AllStationsTable({ rows }: { rows: AllStationRow[] }) {
  return (
    <BrowseTable
      rows={rows}
      columns={allColumns}
      rowKey={(r) => r.key}
      empty="No stations."
      defaultSort={{ id: 'station', dir: 'asc' }}
      placeholder="Station, town or ID"
      searchText={(r) => `${r.name} ${r.kind}`}
      facets={[
        { id: 'where', label: 'Where', value: (r) => r.where },
        { id: 'kind', label: 'Kind', value: (r) => r.kind },
      ]}
      urlSync
      urlPreserve={['kind']}
    />
  );
}

const cameraColumns: DataColumn<CameraStationRow>[] = [
  {
    id: 'station', header: 'Camera', sticky: true, sortValue: (r) => r.name,
    cell: (r) => nameCell(r, `${r.state}${r.elevationFt != null ? ` · ${r.elevationFt.toLocaleString('en-US')} ft` : ''}`, { map: 'weather', lat: r.lat, lng: r.lng }),
  },
  { id: 'preview', header: 'Preview', sortValue: (r) => r.presentation === 'link' ? 2 : r.stillUrl ? 0 : 1, cell: (r) => r.presentation === 'link' ? <Link href={r.href} aria-label={`${r.name} (link only)`}><CameraThumbPlaceholder linkOnly /></Link> : r.stillUrl ? <Link href={r.href}><CameraThumbStill src={r.stillUrl} alt={r.name} /></Link> : <Link href={r.href} className="font-bold underline">View camera</Link> },
  { id: 'shows', header: 'View', sortValue: (r) => r.presentation, cell: (r) => <span className="whitespace-nowrap">{r.manual ? 'Snow stake' : r.presentation === 'link' ? 'External link' : r.presentation === 'embed-image' ? 'Source image' : r.presentation === 'embed-mp4' ? 'Timelapse' : 'Video player'}</span> },
  {
    id: 'source', header: 'Operator', sortValue: (r) => r.operator,
    cell: (r) => sourceCell(r.operator, r.viewUrl, `${r.operator}${r.hostCredit ? ` · ${r.hostCredit}` : ''}`),
  },
];

export function CameraStationsTable({ rows }: { rows: CameraStationRow[] }) {
  return (
    <BrowseTable
      rows={rows}
      columns={cameraColumns}
      rowKey={(r) => r.id}
      empty="No cameras."
      defaultSort={{ id: 'preview', dir: 'asc' }}
      placeholder="Camera, mountain or state"
      searchText={(r) => `${r.name} ${r.state} ${r.operator}`}
      facets={[{ id: 'state', label: 'State', value: (r) => r.state }]}
      urlSync
      urlPreserve={['kind']}
    />
  );
}
