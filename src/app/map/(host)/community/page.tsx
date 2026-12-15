import { redirectLegacyMapRoute } from '@/lib/maps/map-legacy-route';
import { mapPageTitle } from '@/lib/maps/map-types';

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
  redirectLegacyMapRoute('community', await searchParams);
}