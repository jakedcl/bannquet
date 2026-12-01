import PageWrapper from '@/components/ui/PageWrapper';
import { PageHero } from '@/components/hub/PageHero';
import { MountainPlaceSearch } from '@/components/mountain-weather/MountainPlaceSearch';
import { WeatherPlacesDirectory } from '@/components/weather/WeatherPlacesDirectory';
import { allMountainPlaces, MOUNTAIN_STATES, placeCount } from '@/lib/mountain-weather/places';
import { mountainWeatherPath } from '@/lib/mountain-weather/slugs';
import { loadPlacesDirectory } from '@/lib/weather-hub';

export const metadata = { title: 'Places' };

export const dynamic = 'force-dynamic';

export default async function WeatherPlacesPage() {
  const searchPlaces = allMountainPlaces().map((place) => ({
    name: place.name,
    href: mountainWeatherPath(place.state, place.sectionId, place.id),
    sectionTitle: place.sectionTitle,
    stateName: MOUNTAIN_STATES.find((s) => s.code === place.state)?.name ?? place.state,
  }));

  const states = await loadPlacesDirectory();

  return (
    <PageWrapper>
      <PageHero
        eyebrow="Mountain weather"
        title="Places"
        subtitle={`${placeCount()} peaks and bases — current NWS grid temperature and wind.`}
      />
      <div className="mx-auto max-w-3xl space-y-4 px-4 pb-12 pt-4">
        <MountainPlaceSearch places={searchPlaces} />
        <WeatherPlacesDirectory states={states} />
      </div>
    </PageWrapper>
  );
}