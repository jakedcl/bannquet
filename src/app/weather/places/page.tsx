import PageWrapper from '@/components/ui/PageWrapper';
import { PageHero } from '@/components/hub/PageHero';
import { Switcher } from '@/components/hub/Switcher';
import { MountainWeatherPlacesMap } from '@/components/mountain-weather/MountainWeatherPlacesMapLazy';
import { PlacesBrowser } from '@/components/weather/PlacesBrowser';
import { allMountainPlaces, MOUNTAIN_STATES, placeCount } from '@/lib/mountain-weather/places';
import { mountainWeatherPath } from '@/lib/mountain-weather/slugs';
import type { PlaceBrowseRow } from '@/lib/mountain-weather/places-browser';
import { placesMapPins } from '@/lib/mountain-weather/places-map-pins';
import { loadPlacesDirectory } from '@/lib/weather-hub';

export const metadata = { title: 'Places' };

export const dynamic = 'force-dynamic';

export default async function WeatherPlacesPage({ searchParams }: { searchParams: Promise<{ view?: string | string[] }> }) {
  const rawView = (await searchParams).view;
  const view = (Array.isArray(rawView) ? rawView[0] : rawView) === 'map' ? 'map' : 'list';
  const states = await loadPlacesDirectory();
  const now = new Map(states.flatMap((st) => st.sections.flatMap((sec) => sec.places.map((p) => [p.href, p] as const))));
  const rows: PlaceBrowseRow[] = allMountainPlaces().map((place) => {
    const href = mountainWeatherPath(place.state, place.sectionId, place.id);
    const live = now.get(href);
    return {
      id: place.id,
      name: place.name,
      href,
      state: place.state,
      stateName: MOUNTAIN_STATES.find((s) => s.code === place.state)?.name ?? place.state,
      sectionTitle: place.sectionTitle,
      elevationFt: place.elevationFt,
      isBase: place.isBase,
      lat: place.lat,
      lng: place.lng,
      tempF: live?.tempF ?? null,
      wind: live?.wind ?? null,
    };
  });

  return (
    <PageWrapper>
      <PageHero
        eyebrow="Weather"
        title="Places"
        subtitle={`${placeCount()} peaks and bases. Pick a mountain for its forecast, what nearby stations are measuring, snow, and radar.`}
      />
      <div className="mx-auto max-w-3xl space-y-4 px-4 pb-12 pt-4">
        <Switcher
          label="Places view"
          value={view}
          items={[
            { id: 'list', label: 'List', href: '/weather/places' },
            { id: 'map', label: 'Map', href: '/weather/places?view=map' },
          ]}
        />
        {view === 'map' ? (
          <MountainWeatherPlacesMap pins={placesMapPins(states)} />
        ) : (
          <PlacesBrowser rows={rows} states={MOUNTAIN_STATES.map((s) => ({ code: s.code, name: s.name }))} />
        )}
      </div>
    </PageWrapper>
  );
}