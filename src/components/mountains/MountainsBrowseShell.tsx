'use client';

import Link from 'next/link';
import { Suspense, useState, type ReactNode } from 'react';
import { HubPage } from '@/components/hub/Page';
import { ConditionsCategorySwitcher } from '@/components/conditions/ConditionsCategorySwitcher';
import { MountainsDirectoryMap } from '@/components/mountains/MountainsDirectoryMapLazy';
import { MountainsTable, type MountainTableRow } from '@/components/mountains/MountainsTable';
import { SearchBar } from '@/components/ui/SearchBar';
import { PEAK_FINDER_LINK } from '@/lib/sections';
import type { MountainsCategoryView } from '@/lib/conditions/category-view';
import { buildMountainsFilterQuery } from '@/lib/mountains-filter-query';

export function MountainsBrowseShell({
  view,
  state,
  list,
  rows,
  canMark,
  signedIn,
  stationsPanel,
  camerasPanel,
}: {
  view: MountainsCategoryView;
  state: string;
  list: string;
  rows: MountainTableRow[];
  canMark: boolean;
  signedIn: boolean;
  stationsPanel: ReactNode;
  camerasPanel: ReactNode;
}) {
  const [query, setQuery] = useState('');
  const filterQuery = (extra: Record<string, string>) => buildMountainsFilterQuery(state, list, extra);

  const switcherItems = [
    { id: 'peaks', label: 'Peaks', href: `/peaks${filterQuery({})}`, icon: 'mountain' as const },
    { id: 'stations', label: 'Stations', href: `/peaks${filterQuery({ view: 'stations' })}`, icon: 'station' as const },
    { id: 'cameras', label: 'Cameras', href: `/peaks${filterQuery({ view: 'cameras' })}`, icon: 'webcam' as const },
    { id: 'map', label: 'Map', href: `/peaks${filterQuery({ view: 'map' })}`, icon: 'map' as const },
  ];

  const showSearch = view === 'peaks' || view === 'map';

  const heroTools = (
    <div className="flex w-full min-w-0 max-w-full flex-col items-stretch gap-2 sm:max-w-md sm:items-end">
      <ConditionsCategorySwitcher
        label="Mountains"
        value={view}
        className="w-full min-w-0 max-w-full"
        items={switcherItems}
      />
      {showSearch ? (
        <SearchBar value={query} onChange={setQuery} placeholder="Mountain or region" />
      ) : null}
      <p className="flex flex-wrap gap-x-3 gap-y-1 text-[11px] font-bold uppercase tracking-wide text-on-dark/85">
        <Link href="/weather/snow" className="underline">
          Snow &amp; avalanche
        </Link>
        <Link href={PEAK_FINDER_LINK.href} className="underline">
          {PEAK_FINDER_LINK.label}
        </Link>
      </p>
    </div>
  );

  return (
    <HubPage
      eyebrow="Explore"
      title="Mountains"
      subtitle="Challenge-list summits and Northeast peaks — forecasts, live stations, cameras, and maps."
      width="5xl"
      heroLayout="split"
      trailing={heroTools}
    >
      {view === 'stations' ? stationsPanel : null}
      {view === 'cameras' ? camerasPanel : null}
      {view === 'map' ? (
        <Suspense fallback={null}>
          <MountainsDirectoryMap
            rows={rows}
            initialState={state}
            initialList={list}
            query={query}
            onQueryChange={setQuery}
          />
        </Suspense>
      ) : null}
      {view === 'peaks' ? (
        <MountainsTable
          rows={rows}
          initialState={state}
          initialList={list}
          query={query}
          onQueryChange={setQuery}
          canMark={canMark}
          signedIn={signedIn}
          view={view}
        />
      ) : null}
    </HubPage>
  );
}