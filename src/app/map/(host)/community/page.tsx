import { CommunityMapLoader } from '@/components/map/host/CommunityMapLoader';
import { selectionFromParams } from '@/lib/maps/map-explore';
import { normalizeBasemap } from '@/lib/maps/map';
import { mapPageTitle } from '@/lib/maps/map-types';
import { mapViewFromRecord } from '@/lib/maps/map-view';

export const metadata = { title: mapPageTitle('community') };

export const dynamic = 'force-dynamic';

export default async function CommunityMapPage({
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
  const initialBasemap = normalizeBasemap(params.basemap);

  return (
    <CommunityMapLoader initialSelection={initialSelection} initialBasemap={initialBasemap} initialView={initialView} />
  );
}
