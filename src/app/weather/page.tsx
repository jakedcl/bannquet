import Link from 'next/link';
import { redirect } from 'next/navigation';
import PageWrapper from '@/components/ui/PageWrapper';
import { PageHero } from '@/components/hub/PageHero';
import WeatherTicker from '@/components/ui/WeatherTicker';
import { chipClass } from '@/components/hub/Button';
import { Card } from '@/components/hub/Card';
import { ListGroup, ListRow } from '@/components/hub/ListRow';
import { hubPlaceShortcutsByState } from '@/lib/mountain-weather/place-coverage-score';
import { allMountainPlaces, MOUNTAIN_STATES, placeCount } from '@/lib/mountain-weather/places';
import { MountainPlaceSearch } from '@/components/mountain-weather/MountainPlaceSearch';
import { isRegionCode } from '@/lib/regions';
import { WEATHER_INTERACTIVE_MAP_HREF } from '@/lib/maps/map-types';
import { mountainWeatherPath } from '@/lib/mountain-weather/slugs';
import type { MountainStateCode } from '@/lib/mountain-weather/slugs';
import {
  WEATHER_EXPLORE_MAP_LABEL,
  WEATHER_MAPS_HUB_LABEL,
  WEATHER_STATE_LINKS,
} from '@/lib/sections';

export const metadata = { title: 'Weather' };

export const dynamic = 'force-dynamic';

export default async function MountainWeatherPage({ searchParams }: { searchParams: Promise<{ state?: string }> }) {
  const { state } = await searchParams;
  if (state && isRegionCode(state)) {
    redirect(mountainWeatherPath(state as MountainStateCode));
  }

  const searchPlaces = allMountainPlaces().map((place) => ({
    name: place.name,
    href: mountainWeatherPath(place.state, place.sectionId, place.id),
    sectionTitle: place.sectionTitle,
    stateName: MOUNTAIN_STATES.find((s) => s.code === place.state)?.name ?? place.state,
  }));

  return (
    <PageWrapper className="hub">
      <PageHero
        photo
        title="Weather"
        subtitle={`${placeCount()} peaks and bases across New York, Vermont, New Hampshire and Maine.`}
      />
      <div className="mx-auto max-w-3xl space-y-4 px-4 pb-12 pt-4">
        <WeatherTicker />
        <MountainPlaceSearch
          places={searchPlaces}
          shortcuts={hubPlaceShortcutsByState().map((row) => ({ name: row.name, href: row.href }))}
        />
        <Card padded={false}>
          <ListGroup bare>
            <ListRow
              href="/weather/places"
              title="Places"
              subtitle="Every peak and base with current grid temperature and wind"
            />
            <ListRow
              href="/weather/alerts"
              title="Alerts"
              subtitle="Active NWS warnings, watches and advisories for the Northeast"
            />
            <ListRow
              href={WEATHER_INTERACTIVE_MAP_HREF}
              title={WEATHER_EXPLORE_MAP_LABEL}
              subtitle="Radar, stations, snow and other live layers on an interactive map"
            />
            <ListRow
              href="/weather/sources"
              title="Sources"
              subtitle="Every feed, how often it updates, and who runs each station and webcam"
            />
            <ListRow
              href="/weather/forecast"
              title="Forecasts"
              subtitle="NWS forecasts for every place and what the forecasters are saying"
            />
            <ListRow
              href="/weather/stations"
              title="Stations"
              subtitle="Live extremes plus every weather station: summits, mountainsides, towns and resorts"
            />
            <ListRow
              href="/weather/webcams"
              title="Webcams"
              subtitle="Summit and road cameras linked to places and stations — mostly links, embed only where allowed"
            />
            <ListRow
              href="/weather/snow"
              title="Snow"
              subtitle="Chance of snow, snow cover and avalanche forecasts"
            />
            <ListRow
              href="/weather/maps"
              title={WEATHER_MAPS_HUB_LABEL}
              subtitle="Radar, satellite, lightning, alerts and outlooks"
            />
          </ListGroup>
        </Card>
        <Card title="State pages">
          <div className="flex flex-wrap gap-1">
            {WEATHER_STATE_LINKS.map((state) => (
              <Link
                key={state.href}
                href={state.href}
                className={chipClass(false, '!min-h-8 !px-1.5 !py-0.5 !text-tag !leading-tight normal-case')}
              >
                {state.label}
              </Link>
            ))}
          </div>
        </Card>
      </div>
    </PageWrapper>
  );
}