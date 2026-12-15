import { redirectLegacyMapRoute } from '@/lib/maps/map-legacy-route';
import { mapPageTitle } from '@/lib/maps/map-types';

export const metadata = { title: mapPageTitle('backcountry') };

export const dynamic = 'force-dynamic';

export default async function BackcountryMapPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  redirectLegacyMapRoute('hike', await searchParams);
}