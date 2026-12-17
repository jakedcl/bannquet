'use client';

import { Suspense } from 'react';
import { HubPage } from '@/components/hub/Page';
import { Switcher } from '@/components/hub/Switcher';
import { PlacesDirectoryMap } from '@/components/weather/PlacesDirectoryMapLazy';
import { PlacesTable } from '@/components/weather/PlacesTable';
import type { PlaceBrowseTableRow } from '@/lib/places-browse-data';
import { buildPlacesFilterQuery } from '@/lib/places-filter-query';

export function PlacesBrowseShell(props: {
  basePath: string;
  view: 'list' | 'map';
  state: string;
  region: string;
  kind: string;
  rows: PlaceBrowseTableRow[];
}) {
  return (
    <Suspense fallback={null}>
      <PlacesBrowseShellInner {...props} />
    </Suspense>
  );
}

function PlacesBrowseShellInner({
  basePath,
  view,
  state,
  region,
  kind,
  rows,
}: {
  basePath: string;
  view: 'list' | 'map';
  state: string;
  region: string;
  kind: string;
  rows: PlaceBrowseTableRow[];
}) {
  const filterQuery = (extra: Record<string, string>) => buildPlacesFilterQuery(state, region, kind, extra);

  const heroTools = (
    <div className="flex w-full min-w-0 flex-col items-stretch gap-2 sm:max-w-sm sm:items-end">
      <Switcher
        label="Places view"
        value={view}
        className="w-full sm:w-auto"
        items={[
          { id: 'list', label: 'List', href: `${basePath}${filterQuery({})}`, icon: 'list' },
          { id: 'map', label: 'Map', href: `${basePath}${filterQuery({ view: 'map' })}`, icon: 'map' },
        ]}
      />
    </div>
  );

  return (
    <HubPage
      eyebrow="Explore"
      title="Places"
      subtitle="Curated mountains, freshwater river gauges, and saltwater fishing hubs across the Northeast."
      width="4xl"
      heroLayout="split"
      trailing={heroTools}
    >
      {view === 'map' ? (
        <PlacesDirectoryMap rows={rows} initialState={state} initialRegion={region} initialKind={kind} />
      ) : (
        <PlacesTable rows={rows} initialState={state} initialRegion={region} initialKind={kind} />
      )}
    </HubPage>
  );
}