'use client';

import Link from 'next/link';
import { Suspense } from 'react';
import { Card } from '@/components/hub/Card';
import { HubPage } from '@/components/hub/Page';
import { Switcher } from '@/components/hub/Switcher';
import { PoiDirectoryMap } from '@/components/poi/PoiDirectoryMapLazy';
import { PoiTable } from '@/components/poi/PoiTable';
import type { PoiBrowseRow } from '@/lib/poi-browse-data';
import { buildPlacesFilterQuery } from '@/lib/places-filter-query';
import { POI_INDEX_HREF } from '@/lib/sections';

export type PoiBrowseView = 'list' | 'map';

export function PoiBrowseShell(props: {
  view: PoiBrowseView;
  state: string;
  region: string;
  kind: string;
  rows: PoiBrowseRow[];
  counts: { mountain: number; freshwater: number; saltwater: number };
}) {
  return (
    <Suspense fallback={null}>
      <PoiBrowseShellInner {...props} />
    </Suspense>
  );
}

function PoiBrowseShellInner({
  view,
  state,
  region,
  kind,
  rows,
  counts,
}: {
  view: PoiBrowseView;
  state: string;
  region: string;
  kind: string;
  rows: PoiBrowseRow[];
  counts: { mountain: number; freshwater: number; saltwater: number };
}) {
  const basePath = POI_INDEX_HREF;
  const filterQuery = (extra: Record<string, string>) => buildPlacesFilterQuery(state, region, kind, extra);

  const heroTools = (
    <div className="flex w-full min-w-0 flex-col items-stretch gap-2 sm:max-w-sm sm:items-end">
      <Switcher
        label="Points of interest view"
        value={view}
        className="w-full sm:w-auto"
        items={[
          { id: 'list', label: 'List', href: `${basePath}${filterQuery({})}`, icon: 'list' },
          { id: 'map', label: 'Map', href: `${basePath}${filterQuery({ view: 'map' })}`, icon: 'map' },
        ]}
      />
      <Link href="/map" className="text-[11px] font-bold uppercase tracking-wide text-on-dark/85 underline">
        Full map
      </Link>
    </div>
  );

  const summary = `${counts.mountain} mountains · ${counts.freshwater} river gauges · ${counts.saltwater} coast spots`;

  return (
    <HubPage
      eyebrow="Explore"
      title="Points of Interest"
      subtitle="Hand-picked mountains, river gauges, and coast spots — each with linked forecasts, stations, webcams, or marine readings."
      width="5xl"
      heroLayout="split"
      trailing={heroTools}
    >
      <Card title="Curated directory" bodyClassName="text-sm text-ink-2">
        <p className="mb-4">{summary}</p>
        {view === 'map' ? (
          <PoiDirectoryMap rows={rows} initialState={state} initialRegion={region} initialKind={kind} />
        ) : (
          <PoiTable rows={rows} initialState={state} initialRegion={region} initialKind={kind} />
        )}
      </Card>
    </HubPage>
  );
}