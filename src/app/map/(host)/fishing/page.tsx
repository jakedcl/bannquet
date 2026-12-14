import { FishingScreen } from '@/components/map/host/FishingScreen';
import { normalizeBasemap } from '@/lib/maps/map';
import { isMapBaseMode } from '@/lib/maps/map-base-mode';
import { mapPageTitle } from '@/lib/maps/map-types';
import { mapViewFromRecord } from '@/lib/maps/map-view';

export const metadata = { title: mapPageTitle('fishing') };

export const dynamic = 'force-dynamic';

export default async function FishingMapPage({
  searchParams,
}: {
  searchParams: Promise<{ basemap?: string; lat?: string; lng?: string; zoom?: string }>;
}) {
  const params = await searchParams;
  const basemap = normalizeBasemap(params.basemap);
  return (
    <FishingScreen
      initialView={mapViewFromRecord(params)}
      initialBasemap={basemap && isMapBaseMode(basemap) ? basemap : null}
    />
  );
}
