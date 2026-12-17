'use client';

import { useState } from 'react';
import { HubPage } from '@/components/hub/Page';
import { Switcher } from '@/components/hub/Switcher';
import { SearchBar } from '@/components/ui/SearchBar';
import { MountainWeatherPlacesMap } from '@/components/mountain-weather/MountainWeatherPlacesMapLazy';
import { PlacesTable } from '@/components/weather/PlacesTable';
import { placesMapPins } from '@/lib/mountain-weather/places-map-pins';
import type { PlaceBrowseTableRow } from '@/lib/places-browse-data';
import { buildPlacesFilterQuery } from '@/lib/places-filter-query';
import type { StatePlacesDirectory } from '@/lib/weather-hub';

export function PlacesBrowseShell({
  basePath,
  view,
  state,
  region,
  kind,
  rows,
  states,
}: {
  basePath: string;
  view: 'list' | 'map';
  state: string;
  region: string;
  kind: string;
  rows: PlaceBrowseTableRow[];
  states: StatePlacesDirectory[];
}) {
  const [query, setQuery] = useState('');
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
      {view === 'list' ? (
        <SearchBar value={query} onChange={setQuery} placeholder="Place name or region" />
      ) : null}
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
        <MountainWeatherPlacesMap pins={placesMapPins(states)} />
      ) : (
        <PlacesTable
          rows={rows}
          initialState={state}
          initialRegion={region}
          initialKind={kind}
          query={query}
          onQueryChange={setQuery}
        />
      )}
    </HubPage>
  );
}