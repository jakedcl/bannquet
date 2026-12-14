import { Switcher } from '@/components/hub/Switcher';
import { MountainWeatherPlacesMap } from '@/components/mountain-weather/MountainWeatherPlacesMapLazy';
import { PlacesBrowser } from '@/components/weather/PlacesBrowser';
import { MOUNTAIN_STATES } from '@/lib/mountain-weather/places';
import { placesMapPins } from '@/lib/mountain-weather/places-map-pins';
import { loadPlaceBrowseData } from '@/lib/places-browse-data';

/** The Mountains list (or its map view), shared by `/weather` and `/weather/places`. */
export async function PlacesPageBody({ basePath, view }: { basePath: string; view: 'list' | 'map' }) {
  const { states, rows } = await loadPlaceBrowseData();
  return (
    <>
      <Switcher
        label="Mountains view"
        value={view}
        items={[
          { id: 'list', label: 'List', href: basePath, icon: 'list' },
          { id: 'map', label: 'Map', href: `${basePath}?view=map`, icon: 'map' },
        ]}
      />
      {view === 'map' ? (
        <MountainWeatherPlacesMap pins={placesMapPins(states)} />
      ) : (
        <PlacesBrowser rows={rows} states={MOUNTAIN_STATES.map((s) => ({ code: s.code, name: s.name }))} />
      )}
    </>
  );
}

/** Reads `?view=` the same way on both pages. */
export function placesViewParam(raw: string | string[] | undefined): 'list' | 'map' {
  return (Array.isArray(raw) ? raw[0] : raw) === 'map' ? 'map' : 'list';
}
