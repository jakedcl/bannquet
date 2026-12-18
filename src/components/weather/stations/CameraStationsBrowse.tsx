'use client';

import Link from 'next/link';
import { Tag } from '@/components/hub/Button';
import { BrowseTable } from '@/components/ui/BrowseTable';
import type { DataColumn } from '@/components/ui/DataTable';
import { MapSpotLink } from '@/components/map/MapSpotLink';
import type { WebcamAvailabilityState } from '@/lib/mountain-weather/webcam-availability';
import type { CameraStationRow } from '@/lib/mountain-weather/water-stations';

type CameraRow = CameraStationRow & { availability: WebcamAvailabilityState };

const columns: DataColumn<CameraRow>[] = [
  {
    id: 'station',
    header: 'Camera',
    sticky: true,
    sortValue: (r) => r.name,
    cell: (r) => (
      <span className="block min-w-40 whitespace-normal">
        <Link href={r.href} className="font-bold underline">
          {r.name}
        </Link>
        {r.availability === 'unknown' ? (
          <Tag kind="outline" className="ml-1.5 align-middle">
            Status unknown
          </Tag>
        ) : null}
        <MapSpotLink
          map="weather"
          lat={r.lat}
          lng={r.lng}
          label={r.name}
          className="ml-1.5"
        />
        <span className="block text-xs text-ink-2">
          {r.state}
          {r.elevationFt != null ? ` · ${r.elevationFt.toLocaleString('en-US')} ft` : ''}
        </span>
      </span>
    ),
  },
  {
    id: 'shows',
    header: 'Shows',
    sortValue: (r) => (r.manual ? 1 : 0),
    cell: (r) => <span className="whitespace-nowrap">{r.manual ? 'Snow stake photo' : 'Live view'}</span>,
  },
  {
    id: 'source',
    header: 'Operator',
    sortValue: (r) => r.operator,
    cell: (r) => (
      <a
        href={r.viewUrl}
        target="_blank"
        rel="noopener noreferrer"
        title={`${r.operator}${r.hostCredit ? ` · ${r.hostCredit}` : ''}`}
        className="whitespace-nowrap underline"
      >
        {r.operator}
      </a>
    ),
  },
];

function CameraTable({
  rows,
  empty,
}: {
  rows: CameraRow[];
  empty: string;
}) {
  return (
    <BrowseTable
      rows={rows}
      columns={columns}
      rowKey={(r) => r.id}
      empty={empty}
      defaultSort={{ id: 'station', dir: 'asc' }}
      placeholder="Camera, mountain or state"
      searchText={(r) => `${r.name} ${r.state} ${r.operator}`}
      facets={[{ id: 'state', label: 'State', value: (r) => r.state }]}
      urlSync
      urlPreserve={['kind', 'display']}
    />
  );
}

export function CameraStationsBrowse({
  primary,
  unavailable,
}: {
  primary: CameraRow[];
  unavailable: CameraRow[];
}) {
  return (
    <div className="space-y-6">
      <CameraTable rows={primary} empty="No cameras match your filters." />
      {unavailable.length > 0 ? (
        <section>
          <h3 className="mb-2 font-heading text-body font-bold uppercase">Unavailable</h3>
          <p className="mb-3 text-xs text-ink-2">
            These embeds are not playable right now. Each camera page still has the operator link if you want to check
            directly.
          </p>
          <CameraTable rows={unavailable} empty="No unavailable cameras." />
        </section>
      ) : null}
    </div>
  );
}