import { redirectLegacyMapRoute } from '@/lib/maps/map-legacy-route';
import { mapPageTitle } from '@/lib/maps/map-types';

export const metadata = { title: mapPageTitle('weather') };

export const dynamic = 'force-dynamic';

export default async function WeatherMapPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  redirectLegacyMapRoute('weather', await searchParams);
}