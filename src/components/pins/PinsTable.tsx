'use client';

import Link from 'next/link';
import { BrowseTable } from '@/components/ui/BrowseTable';
import type { DataColumn } from '@/components/ui/DataTable';
import { isPinKind, PIN_KIND_LABELS } from '@/lib/pin-kinds';
import { IconLabel } from '@/components/icons/IconLabel';
import { pinMapHref } from '@/lib/maps/map-scene/deep-link';
import { pinSourceFacetLabel, type PinSourceBucket } from '@/lib/pin-source';
import type { CommunityPinRow } from '@/lib/community-lists';

export function PinsTable({ rows }: { rows: CommunityPinRow[] }) {
  const columns: DataColumn<CommunityPinRow>[] = [
    {
      id: 'title',
      header: 'Name',
      sticky: true,
      sortValue: (row) => row.title,
      cell: (row) => <Link href={`/pins/${row.id}`} className="font-bold underline">{row.title}</Link>,
    },
    {
      id: 'kind',
      header: 'Type',
      sortValue: (row) => (isPinKind(row.kind) ? PIN_KIND_LABELS[row.kind] : row.kind),
      cell: (row) => (isPinKind(row.kind) ? <IconLabel icon={row.kind}>{PIN_KIND_LABELS[row.kind]}</IconLabel> : row.kind),
    },
    {
      id: 'near',
      header: 'Area',
      hint: 'Worked out from the pin’s position: the closest place Bannquet covers.',
      sortValue: (row) => row.near ?? '\uffff',
      cell: (row) => (row.near ? (
        <span>Near {row.near}</span>
      ) : '—'),
    },
    {
      id: 'who',
      header: 'Member',
      sortValue: (row) => row.who,
      cell: (row) => {
        const member = row.handle
          ? <Link href={`/user/${row.handle}`} className="underline">{row.who}</Link>
          : row.who;
        if (!row.source) return member;
        return (
          <span className="block">
            {member}
            <span className="block text-sm">{pinSourceFacetLabel('imported')}</span>
          </span>
        );
      },
    },
    {
      id: 'map',
      header: 'Map',
      sortValue: () => null,
      cell: (row) => (
        <Link href={pinMapHref(row)} className="text-sm font-bold underline whitespace-nowrap">
          Show on map
        </Link>
      ),
    },
  ];

  return (
    <BrowseTable
      rows={rows}
      columns={columns}
      rowKey={(row) => row.id}
      empty="No pins yet."
      defaultSort={{ id: 'near', dir: 'asc' }}
      placeholder="Name, member, or area"
      searchText={(row) => `${row.title} ${row.who} ${row.handle ?? ''} ${row.near ?? ''} ${row.source ?? ''}`}
      facets={[
        {
          id: 'kind',
          label: 'Type',
          value: (row) => (isPinKind(row.kind) ? PIN_KIND_LABELS[row.kind] : null),
        },
        {
          id: 'source',
          label: 'Origin',
          value: (row) => row.sourceBucket,
          labelFor: (id) => pinSourceFacetLabel(id as PinSourceBucket),
        },
      ]}
    />
  );
}