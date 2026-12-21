'use client';

import Link from 'next/link';
import { Suspense, type ReactNode } from 'react';
import { HubPage } from '@/components/hub/Page';
import { ConditionsCategorySwitcher } from '@/components/conditions/ConditionsCategorySwitcher';
import { MountainsDirectoryMap } from '@/components/mountains/MountainsDirectoryMapLazy';
import { MountainsTable, type MountainTableRow } from '@/components/mountains/MountainsTable';
import { conditionsTabHref } from '@/lib/conditions/hub-paths';
import { PEAK_FINDER_LINK } from '@/lib/sections';
import type { MountainsCategoryView } from '@/lib/conditions/category-view';
import type { MountainsListFilterOption } from '@/components/mountains/MountainsTable';
import { buildMountainsFilterQuery } from '@/lib/mountains-filter-query';

export function MountainsBrowseShell(props: {
  view: MountainsCategoryView;
  state: string;
  list: string;
  initialType: string;
  rows: MountainTableRow[];
  canMark: boolean;
  signedIn: boolean;
  listOptions: MountainsListFilterOption[];
  peaksByList: Record<string, string[]>;
  stationsPanel: ReactNode;
  camerasPanel: ReactNode;
}) {
  return (
    <Suspense fallback={null}>
      <MountainsBrowseShellInner {...props} />
    </Suspense>
  );
}

function MountainsBrowseShellInner({
  view,
  state,
  list,
  initialType,
  rows,
  canMark,
  signedIn,
  listOptions,
  peaksByList,
  stationsPanel,
  camerasPanel,
}: {
  view: MountainsCategoryView;
  state: string;
  list: string;
  initialType: string;
  rows: MountainTableRow[];
  canMark: boolean;
  signedIn: boolean;
  listOptions: MountainsListFilterOption[];
  peaksByList: Record<string, string[]>;
  stationsPanel: ReactNode;
  camerasPanel: ReactNode;
}) {
  const filterQuery = (extra: Record<string, string>) =>
    buildMountainsFilterQuery(state, list, extra, initialType);

  const switcherItems = [
    { id: 'peaks', label: 'Peaks', href: `/peaks${filterQuery({})}`, icon: 'mountain' as const },
    { id: 'stations', label: 'Stations', href: `/peaks${filterQuery({ view: 'stations' })}`, icon: 'station' as const },
    { id: 'cameras', label: 'Cameras', href: `/peaks${filterQuery({ view: 'cameras' })}`, icon: 'webcam' as const },
    { id: 'map', label: 'Map', href: `/peaks${filterQuery({ view: 'map' })}`, icon: 'map' as const },
  ];

  const heroTools = (
    <div className="flex w-full min-w-0 max-w-full flex-col items-stretch gap-2 sm:max-w-md sm:items-end">
      <ConditionsCategorySwitcher
        label="Mountains"
        value={view}
        className="w-full min-w-0 max-w-full"
        items={switcherItems}
      />
      <p className="flex flex-wrap gap-x-3 gap-y-1 text-[11px] font-bold uppercase tracking-wide text-on-dark/85">
        <Link href={conditionsTabHref('snow')} className="underline">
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
        <MountainsDirectoryMap
          rows={rows}
          initialState={state}
          initialList={list}
          initialType={initialType}
          listOptions={listOptions}
          peaksByList={peaksByList}
        />
      ) : null}
      {view === 'peaks' ? (
        <MountainsTable
          rows={rows}
          initialState={state}
          initialList={list}
          initialType={initialType}
          canMark={canMark}
          signedIn={signedIn}
          listOptions={listOptions}
          peaksByList={peaksByList}
        />
      ) : null}
    </HubPage>
  );
}