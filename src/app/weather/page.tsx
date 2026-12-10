import Link from 'next/link';
import { redirect } from 'next/navigation';
import PageWrapper from '@/components/ui/PageWrapper';
import { PageHero } from '@/components/hub/PageHero';
import WeatherTicker from '@/components/ui/WeatherTicker';
import { chipClass } from '@/components/hub/Button';
import { Card } from '@/components/hub/Card';
import { ListGroup, ListRow } from '@/components/hub/ListRow';
import { PlacesPageBody, placesViewParam } from '@/components/weather/PlacesPageBody';
import { isRegionCode } from '@/lib/regions';
import { WEATHER_INTERACTIVE_MAP_HREF } from '@/lib/maps/map-types';
import { mountainWeatherPath } from '@/lib/mountain-weather/slugs';
import type { MountainStateCode } from '@/lib/mountain-weather/slugs';
import {
  WEATHER_EXPLORE_MAP_LABEL,
  WEATHER_RADAR_LABEL,
  WEATHER_STATE_LINKS,
} from '@/lib/sections';

export const metadata = { title: 'Weather' };

export const dynamic = 'force-dynamic';

/** One plain line per page; nothing here claims more than the page does. */
const MORE_WEATHER = [
  { href: '/weather/alerts', title: 'Alerts', subtitle: 'Active NWS warnings, watches and advisories' },
  { href: '/weather/forecast', title: 'Forecasts', subtitle: 'NWS forecasts for every place and what the forecasters are saying' },
  { href: '/weather/stations', title: 'Stations', subtitle: 'Live readings from summits, mountainsides, towns and resorts' },
  { href: '/weather/snow', title: 'Snow', subtitle: 'Chance of snow and how much is on the ground' },
  { href: '/weather/snow/avalanche', title: 'Avalanche', subtitle: 'Official forecasts from the Mount Washington and Adirondack avalanche centers' },
  { href: '/weather/radar', title: WEATHER_RADAR_LABEL, subtitle: 'Radar and satellite loops, lightning, and NWS maps' },
  { href: '/weather/stations?kind=cameras', title: 'Webcams', subtitle: 'Summit and road cameras' },
  { href: WEATHER_INTERACTIVE_MAP_HREF, title: WEATHER_EXPLORE_MAP_LABEL, subtitle: 'Radar, stations, snow and other live layers on a map' },
] as const;

/** Weather opens on the Mountains list; the rest of the section is one short "More weather" card below it. */
export default async function MountainWeatherPage({
  searchParams,
}: {
  searchParams: Promise<{ state?: string; view?: string | string[] }>;
}) {
  const { state, view } = await searchParams;
  if (state && isRegionCode(state)) {
    redirect(mountainWeatherPath(state as MountainStateCode));
  }

  return (
    <PageWrapper className="hub">
      <PageHero
        photo
        title="Weather"
        subtitle="Forecasts for the Northeast mountains. Pick a mountain, or search them all."
      />
      <div className="mx-auto max-w-3xl space-y-4 px-4 pb-12 pt-4">
        <PlacesPageBody basePath="/weather" view={placesViewParam(view)} />
        <WeatherTicker />
        <Card title="More weather" padded={false}>
          <ListGroup bare>
            {MORE_WEATHER.map((row) => (
              <ListRow key={row.href} href={row.href} title={row.title} subtitle={row.subtitle} />
            ))}
          </ListGroup>
        </Card>
        <Card title="State pages">
          <div className="flex flex-wrap gap-2">
            {WEATHER_STATE_LINKS.map((link) => (
              <Link key={link.href} href={link.href} className={chipClass(false, 'min-h-11')}>
                {link.label}
              </Link>
            ))}
          </div>
        </Card>
      </div>
    </PageWrapper>
  );
}
