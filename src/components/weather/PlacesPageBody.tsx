import { Suspense } from 'react';
import { Switcher } from '@/components/hub/Switcher';
import { MountainWeatherPlacesMap } from '@/components/mountain-weather/MountainWeatherPlacesMapLazy';
import { PlacesTable } from '@/components/weather/PlacesTable';
import { allMountainPlaces } from '@/lib/mountain-weather/places';
import { placesMapPins } from '@/lib/mountain-weather/places-map-pins';
import { loadPlaceBrowseData } from '@/lib/places-browse-data';
import { isRegionCode } from '@/lib/regions';

/** The Places browse list (or its map view) at `/places`. */
export async function PlacesPageBody({
  basePath,
  view,
  state,
  region,
}: {
  basePath: string;
  view: 'list' | 'map';
  state: string;
  region: string;
}) {
  const { states, rows } = await loadPlaceBrowseData();
  const filterQuery = (extra: Record<string, string>) => {
    const params = new URLSearchParams();
    if (state !== 'all') params.set('state', state);
    if (region !== 'all') params.set('region', region);
    for (const [key, value] of Object.entries(extra)) params.set(key, value);
    const q = params.toString();
    return q ? `?${q}` : '';
  };
  return (
    <>
      <Switcher
        label="Places view"
        value={view}
        items={[
          { id: 'list', label: 'List', href: `${basePath}${filterQuery({})}`, icon: 'list' },
          { id: 'map', label: 'Map', href: `${basePath}${filterQuery({ view: 'map' })}`, icon: 'map' },
        ]}
      />
      {view === 'map' ? (
        <MountainWeatherPlacesMap pins={placesMapPins(states)} />
      ) : (
        <Suspense fallback={null}>
          <PlacesTable rows={rows} initialState={state} initialRegion={region} />
        </Suspense>
      )}
    </>
  );
}

/** Reads `?view=` the same way on both pages. */
export function placesViewParam(raw: string | string[] | undefined): 'list' | 'map' {
  return (Array.isArray(raw) ? raw[0] : raw) === 'map' ? 'map' : 'list';
}

export function parsePlacesFilters(raw: {
  state?: string | string[];
  region?: string | string[];
}): { state: string; region: string } {
  const stateRaw = Array.isArray(raw.state) ? raw.state[0] : raw.state;
  const regionRaw = Array.isArray(raw.region) ? raw.region[0] : raw.region;
  const state = stateRaw && isRegionCode(stateRaw) ? stateRaw : 'all';
  let region = 'all';
  if (regionRaw && typeof regionRaw === 'string') {
    const valid = new Set(allMountainPlaces().map((place) => place.sectionId));
    if (valid.has(regionRaw)) region = regionRaw;
  }
  return { state, region };
}
