import PageWrapper from '@/components/ui/PageWrapper';
import { PageHero } from '@/components/hub/PageHero';
import { MapsSection } from '@/components/mountain-weather/MapsSection';
import { readMapsHub } from '@/lib/mountain-weather/read-place-maps';
import { WEATHER_MAPS_HUB_LABEL } from '@/lib/sections';
import { placeCount } from '@/lib/mountain-weather/places';

export const metadata = { title: WEATHER_MAPS_HUB_LABEL };

export const dynamic = 'force-dynamic';

export default async function MountainMapsHubPage() {
  const hub = await readMapsHub();
  return (
    <PageWrapper>
      <PageHero eyebrow="Weather" title={WEATHER_MAPS_HUB_LABEL} />
      <div className="mx-auto max-w-3xl space-y-4 px-4 pb-12 pt-4">
        <p className="text-meta text-ink-2">
          Official forecast and analysis graphics, radar and satellite, and active alerts — grouped by product type with last-updated times in Eastern Time.
        </p>
        <MapsSection data={hub} />
      </div>
    </PageWrapper>
  );
}