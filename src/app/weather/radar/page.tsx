import PageWrapper from '@/components/ui/PageWrapper';
import { PageHero } from '@/components/hub/PageHero';
import { MapsSection } from '@/components/mountain-weather/MapsSection';
import { readMapsHub } from '@/lib/mountain-weather/read-place-maps';
import { WEATHER_RADAR_LABEL } from '@/lib/sections';
import { placeCount } from '@/lib/mountain-weather/places';

export const metadata = { title: WEATHER_RADAR_LABEL };

export const dynamic = 'force-dynamic';

export default async function MountainMapsHubPage() {
  const hub = await readMapsHub();
  return (
    <PageWrapper>
      <PageHero eyebrow="Weather" title={WEATHER_RADAR_LABEL} />
      <div className="mx-auto max-w-3xl space-y-4 px-4 pb-12 pt-4">
        <p className="text-meta text-ink-2">
          Every radar map on the site is here: the Northeast radar mosaic, the nearest-site radar loop, GOES satellite and lightning, official forecast graphics, active alerts and thunderstorm outlooks. Each is labelled with its source and last-updated time in Eastern Time. A place&apos;s Radar tab shows these same maps with its nearest radar site first.
        </p>
        <MapsSection data={hub} />
      </div>
    </PageWrapper>
  );
}