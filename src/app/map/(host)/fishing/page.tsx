import { redirectLegacyMapRoute } from '@/lib/maps/map-legacy-route';
import { mapPageTitle } from '@/lib/maps/map-types';

export const metadata = { title: mapPageTitle('fishing') };

export const dynamic = 'force-dynamic';

export default async function FishingMapPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  redirectLegacyMapRoute('fish', await searchParams);
}