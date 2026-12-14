import { BackcountryScreen } from '@/components/map/host/BackcountryScreen';
import { normalizeBasemap } from '@/lib/maps/map';
import { isMapBaseMode } from '@/lib/maps/map-base-mode';
import { mapPageTitle } from '@/lib/maps/map-types';
import { mapViewFromRecord } from '@/lib/maps/map-view';

export const metadata = { title: mapPageTitle('backcountry') };

export const dynamic = 'force-dynamic';

export default async function BackcountryMapPage({
  searchParams,
}: {
  searchParams: Promise<{ basemap?: string; lat?: string; lng?: string; zoom?: string }>;
}) {
  const params = await searchParams;
  const basemap = normalizeBasemap(params.basemap);
  return (
    <BackcountryScreen
      initialView={mapViewFromRecord(params)}
      initialBasemap={basemap && isMapBaseMode(basemap) ? basemap : null}
    />
  );
}
