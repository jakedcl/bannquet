import { MapPageClient } from '@/components/map/MapPageClient';
import { selectionFromParams } from '@/lib/maps/map-explore';
import { normalizeBasemap } from '@/lib/maps/map';
import { isMapBaseMode } from '@/lib/maps/map-base-mode';
import { mapPageTitle } from '@/lib/maps/map-types';
import { mapViewFromRecord } from '@/lib/maps/map-view';

export const metadata = { title: mapPageTitle('backcountry') };

export const dynamic = 'force-dynamic';

export default async function BackcountryMapPage({
  searchParams,
}: {
  searchParams: Promise<{
    track?: string;
    post?: string;
    pin?: string;
    photo?: string;
    basemap?: string;
    lat?: string;
    lng?: string;
    zoom?: string;
  }>;
}) {
  const params = await searchParams;
  const initialSelection = selectionFromParams(params);
  const initialView = mapViewFromRecord(params);
  const basemapParam = normalizeBasemap(params.basemap);
  const initialBasemap = basemapParam && isMapBaseMode(basemapParam) ? basemapParam : null;

  return (
    <div className="map-bleed hub fixed inset-x-0 top-[var(--bar-h)] bottom-0 z-0 overflow-hidden">
      <MapPageClient
        initialSelection={initialSelection}
        initialBasemap={initialBasemap}
        initialView={initialView}
        mapProfile="backcountry"
      />
    </div>
  );
}