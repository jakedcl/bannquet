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
import { placesHubFilterHref } from '@/lib/conditions/hub-paths';
import { POI_INDEX_HREF } from '@/lib/sections';

export type PoiBrowseView = 'list' | 'map';

export function PoiBrowseShell(props: {
  view: PoiBrowseView;
  state: string;
  region: string;
  kind: string;
  rows: PoiBrowseRow[];
  counts: { mountain: number; freshwater: number; saltwater: number };
  /** Conditions hub Places tab (`/weather?tab=places`). */
  hubPlaces?: boolean;
  embedded?: boolean;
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
  hubPlaces = false,
  embedded = false,
}: {
  view: PoiBrowseView;
  state: string;
  region: string;
  kind: string;
  rows: PoiBrowseRow[];
  counts: { mountain: number; freshwater: number; saltwater: number };
  hubPlaces?: boolean;
  embedded?: boolean;
}) {
  const listHref = hubPlaces
    ? placesHubFilterHref(state, region, kind, {})
    : `${POI_INDEX_HREF}${buildPlacesFilterQuery(state, region, kind, {})}`;
  const mapHref = hubPlaces
    ? placesHubFilterHref(state, region, kind, { view: 'map' })
    : `${POI_INDEX_HREF}${buildPlacesFilterQuery(state, region, kind, { view: 'map' })}`;

  const viewSwitcher = (
    <div className="flex w-full min-w-0 flex-col items-stretch gap-2 sm:max-w-sm sm:items-end">
      <Switcher
        label="Places view"
        value={view}
        className="w-full sm:w-auto"
        items={[
          { id: 'list', label: 'List', href: listHref, icon: 'list' },
          { id: 'map', label: 'Map', href: mapHref, icon: 'map' },
        ]}
      />
      <Link href="/map" className="text-[11px] font-bold uppercase tracking-wide text-on-dark/85 underline">
        Full map
      </Link>
    </div>
  );

  const summary = `${counts.mountain} mountains · ${counts.freshwater} gauges · ${counts.saltwater} coast`;

  const directory = (
    <Card title={embedded ? undefined : 'Directory'} bodyClassName="text-sm text-ink-2">
      <p className="mb-4 text-meta">{summary}</p>
      {view === 'map' ? (
        <PoiDirectoryMap rows={rows} initialState={state} initialRegion={region} initialKind={kind} />
      ) : (
        <PoiTable hubPlaces={hubPlaces} rows={rows} initialState={state} initialRegion={region} initialKind={kind} />
      )}
    </Card>
  );

  if (embedded) {
    return (
      <>
        <div className="mb-4 flex flex-wrap items-center justify-end gap-2">{viewSwitcher}</div>
        {directory}
      </>
    );
  }

  return (
    <HubPage
      eyebrow={hubPlaces ? undefined : 'Explore'}
      title={hubPlaces ? 'Places' : 'Points of Interest'}
      subtitle={
        hubPlaces
          ? 'Mountains, rivers, and coast — open any row for its full forecast page.'
          : 'Hand-picked mountains, river gauges, and coast spots — each with linked forecasts, stations, webcams, or marine readings.'
      }
      width="5xl"
      heroLayout="split"
      trailing={viewSwitcher}
    >
      {directory}
    </HubPage>
  );
}