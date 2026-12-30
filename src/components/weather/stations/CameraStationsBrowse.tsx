'use client';

import Link from 'next/link';
import { Tag } from '@/components/hub/Button';
import { BrowseTable } from '@/components/ui/BrowseTable';
import type { DataColumn } from '@/components/ui/DataTable';
import { MapSpotLink } from '@/components/map/MapSpotLink';
import { CameraThumbPlaceholder, CameraThumbStill } from '@/components/weather/CameraThumbStill';
import {
  cameraDisplayRank,
  type WebcamAvailabilityState,
} from '@/lib/mountain-weather/webcam-availability';
import type { CameraStationRow } from '@/lib/mountain-weather/water-stations';

type CameraRow = CameraStationRow & {
  previewUrl: string | null;
  availability: WebcamAvailabilityState;
};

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
        {r.availability === 'down' ? (
          <Tag kind="outline" className="ml-1.5 align-middle">
            Unavailable
          </Tag>
        ) : r.availability === 'unknown' ? (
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
    id: 'preview',
    header: 'Preview',
    sortValue: (r) => cameraDisplayRank(r),
    cell: (r) => {
      if (r.availability === 'down') {
        return (
          <Link href={r.href} className="text-caption font-semibold text-ink-2 underline">
            Unavailable
          </Link>
        );
      }
      if (r.previewUrl) {
        return (
          <Link href={r.href} aria-label={r.presentation === 'link' ? `${r.name} (link only)` : r.name}>
            <CameraThumbStill src={r.previewUrl} alt={r.name} />
          </Link>
        );
      }
      if (r.presentation === 'link') {
        return (
          <Link href={r.href} aria-label={`${r.name} (link only)`}>
            <CameraThumbPlaceholder linkOnly />
          </Link>
        );
      }
      return (
        <Link href={r.href}>
          <CameraThumbPlaceholder />
        </Link>
      );
    },
  },
  {
    id: 'shows',
    header: 'Shows',
    sortValue: (r) => (r.manual ? 1 : r.presentation === 'link' ? 2 : 0),
    cell: (r) => (
      <span className="whitespace-nowrap">
        {r.manual ? 'Snow stake photo' : r.presentation === 'link' ? 'External link' : 'Live view'}
      </span>
    ),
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

export function CameraStationsBrowse({
  primary,
  unavailable,
}: {
  primary: CameraRow[];
  unavailable: CameraRow[];
}) {
  const allRows = [...primary, ...unavailable];
  return (
    <BrowseTable
      rows={allRows}
      columns={columns}
      rowKey={(r) => r.id}
      empty="No cameras match your filters."
      defaultSort={{ id: 'preview', dir: 'asc' }}
      placeholder="Camera, mountain or state"
      searchText={(r) => `${r.name} ${r.state} ${r.operator}`}
      facets={[{ id: 'state', label: 'State', value: (r) => r.state }]}
      urlSync
      urlPreserve={['kind', 'display']}
    />
  );
}
