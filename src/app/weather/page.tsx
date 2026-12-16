import Link from 'next/link';
import { redirect } from 'next/navigation';
import PageWrapper from '@/components/ui/PageWrapper';
import { PageHero } from '@/components/hub/PageHero';
import WeatherTicker from '@/components/ui/WeatherTicker';
import { Card } from '@/components/hub/Card';
import { ListGroup, ListRow } from '@/components/hub/ListRow';
import { isRegionCode } from '@/lib/regions';
import { mountainWeatherPath } from '@/lib/mountain-weather/slugs';
import type { MountainStateCode } from '@/lib/mountain-weather/slugs';
import { WEATHER_INTERACTIVE_MAP_HREF } from '@/lib/maps/map-types';
import { PEAK_FINDER_LINK, WEATHER_RADAR_LABEL } from '@/lib/sections';

export const metadata = { title: 'Mountains' };

export const dynamic = 'force-dynamic';

const MOUNTAINS_MENU = [
  { href: '/places', title: 'Places', subtitle: 'Every Northeast mountain forecast in one searchable table' },
  { href: '/weather/alerts', title: 'Alerts', subtitle: 'Active warnings, regional bulletins, and avalanche forecasts' },
  { href: '/weather/stations', title: 'Stations', subtitle: 'Live readings from summits, mountainsides, towns, rivers, and tides' },
  { href: '/weather/snow', title: 'Snow', subtitle: 'Regional snow maps, snow stations, and avalanche center forecasts' },
  { href: '/weather/radar', title: WEATHER_RADAR_LABEL, subtitle: 'Radar, satellite, lightning, and forecast map graphics' },
  { href: PEAK_FINDER_LINK.href, title: PEAK_FINDER_LINK.label, subtitle: 'Pick a summit on terrain and see nearby peaks' },
  { href: WEATHER_INTERACTIVE_MAP_HREF, title: 'Weather map', subtitle: 'Stations, forecasts, snow, and radar layers on the map' },
] as const;

/** Mountains section menu (browse lists live at `/places` and sibling pages). */
export default async function MountainWeatherPage({
  searchParams,
}: {
  searchParams: Promise<{ state?: string; view?: string | string[] }>;
}) {
  const { state, view } = await searchParams;
  if (state && isRegionCode(state)) {
    redirect(mountainWeatherPath(state as MountainStateCode));
  }
  if (view) {
    const raw = Array.isArray(view) ? view[0] : view;
    if (raw === 'map' || raw === 'list') {
      redirect(raw === 'map' ? '/places?view=map' : '/places');
    }
  }

  return (
    <PageWrapper className="hub">
      <PageHero
        photo
        title="Mountains"
        subtitle="Forecasts and live conditions for the Northeast mountains."
      />
      <div className="mx-auto max-w-3xl space-y-4 px-4 pb-12 pt-4">
        <Card title="Mountains" padded={false}>
          <ListGroup bare>
            {MOUNTAINS_MENU.map((row) => (
              <ListRow key={row.href} href={row.href} title={row.title} subtitle={row.subtitle} />
            ))}
          </ListGroup>
        </Card>
        <WeatherTicker />
        <p className="text-meta text-ink-2">
          Fishing coast and rivers live under{' '}
          <Link href="/fishing" className="font-bold underline">
            Fishing
          </Link>
          .
        </p>
      </div>
    </PageWrapper>
  );
}