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
import {
  MOUNTAINS_INDEX_HREF,
  MOUNTAINS_INDEX_LABEL,
  PEAK_FINDER_LINK,
  POI_INDEX_HREF,
  POI_INDEX_LABEL,
  WEATHER_RADAR_LABEL,
} from '@/lib/sections';

export const metadata = { title: 'Conditions' };

export const dynamic = 'force-dynamic';

const WEATHER_MENU = [
  { href: POI_INDEX_HREF, title: POI_INDEX_LABEL, subtitle: 'Curated mountains, river gauges, and coast spots with linked forecasts and live readings' },
  { href: MOUNTAINS_INDEX_HREF, title: MOUNTAINS_INDEX_LABEL, subtitle: 'Challenge lists, peak bagging, and every Northeast mountain in one index' },
  { href: '/weather/alerts', title: 'Alerts', subtitle: 'Active warnings, regional bulletins, and avalanche forecasts' },
  { href: '/weather/sun-moon', title: 'Sun and moon', subtitle: 'Today’s sunrise, sunset, and moon for every mountain forecast place' },
  { href: '/weather/stations', title: 'Stations', subtitle: 'Live readings from summits, mountainsides, towns, rivers, and tides' },
  { href: '/weather/webcams', title: 'Webcams', subtitle: 'Live mountain, ski area, and town webcams across the Northeast' },
  { href: '/weather/snow', title: 'Snow & avalanche', subtitle: 'Regional snow maps, snow stations, and avalanche center forecasts' },
  { href: '/weather/radar', title: WEATHER_RADAR_LABEL, subtitle: 'Radar, satellite, lightning, and forecast map graphics' },
  { href: PEAK_FINDER_LINK.href, title: PEAK_FINDER_LINK.label, subtitle: 'Pick a summit on terrain and see nearby peaks' },
  { href: WEATHER_INTERACTIVE_MAP_HREF, title: 'Weather map', subtitle: 'Stations, forecasts, snow, and radar layers on the map' },
] as const;

/** Conditions hub: water rows first, then mountain browse links (full list at `/peaks`). */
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
      redirect(raw === 'map' ? '/peaks?view=map' : '/peaks');
    }
  }

  return (
    <PageWrapper className="hub">
      <PageHero
        photo
        title="Conditions"
        subtitle="Mountain weather and fishing conditions for the Northeast. Pick a summit, check the water, or search it all."
      />
      <div className="mx-auto max-w-3xl space-y-4 px-4 pb-12 pt-4">
        <Card title="Water" padded={false}>
          <ListGroup bare>
            <ListRow
              href="/fishing/freshwater"
              title="Freshwater"
              subtitle="River and lake dashboards, flows, stocking, and access for NY, VT, NH, and ME"
            />
            <ListRow
              href="/fishing/saltwater"
              title="Saltwater"
              subtitle="Coastal spots with tides, marine forecast, regulations, and NOAA tide stations"
            />
          </ListGroup>
        </Card>
        <Card title="Mountains" padded={false}>
          <ListGroup bare>
            {WEATHER_MENU.map((row) => (
              <ListRow key={row.href} href={row.href} title={row.title} subtitle={row.subtitle} />
            ))}
          </ListGroup>
        </Card>
        <WeatherTicker />
      </div>
    </PageWrapper>
  );
}