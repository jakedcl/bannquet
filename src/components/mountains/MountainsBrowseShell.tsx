'use client';

import { Suspense, useState } from 'react';
import { HubPage } from '@/components/hub/Page';
import { SearchBar } from '@/components/ui/SearchBar';
import { ConditionsIndexSwitcher } from '@/components/conditions/ConditionsIndexSwitcher';
import { MountainsDirectoryMap } from '@/components/mountains/MountainsDirectoryMapLazy';
import { MountainsTable, type MountainTableRow } from '@/components/mountains/MountainsTable';
import { PeakFinderLink } from '@/components/peaks/PeakFinderLink';
import { buildMountainsFilterQuery } from '@/lib/mountains-filter-query';

export function MountainsBrowseShell({
  view,
  state,
  list,
  rows,
  canMark,
  signedIn,
}: {
  view: 'list' | 'map';
  state: string;
  list: string;
  rows: MountainTableRow[];
  canMark: boolean;
  signedIn: boolean;
}) {
  const [query, setQuery] = useState('');
  const filterQuery = (extra: Record<string, string>) => buildMountainsFilterQuery(state, list, extra);

  const heroTools = (
    <div className="flex w-full min-w-0 flex-col items-stretch gap-2 sm:max-w-sm sm:items-end">
      <ConditionsIndexSwitcher
        label="Mountains"
        value={view}
        className="w-full sm:w-auto"
        listHref={`/peaks${filterQuery({})}`}
        mapHref={`/peaks${filterQuery({ view: 'map' })}`}
      />
      {view === 'list' ? (
        <SearchBar value={query} onChange={setQuery} placeholder="Mountain or region" />
      ) : null}
    </div>
  );

  return (
    <HubPage
      eyebrow="Explore"
      title="Mountains"
      subtitle="Challenge-list summits and Northeast peaks in one table — forecast dashboards, peak bagging, and maps."
      width="5xl"
      heroLayout="split"
      trailing={heroTools}
    >
      <PeakFinderLink />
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
      ) : (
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
      )}
    </HubPage>
  );
}