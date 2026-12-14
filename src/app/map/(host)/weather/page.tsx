import { WeatherScreen } from '@/components/map/host/WeatherScreen';
import { mapViewFromRecord } from '@/lib/maps/map-view';
import { mapPageTitle } from '@/lib/maps/map-types';
import { weatherMapInventoryUnmapped } from '@/lib/maps/objects/weather-map-inventory';
import { weatherMapObjectsFromConfig } from '@/lib/maps/objects/weather';

export const metadata = { title: mapPageTitle('weather') };

export const dynamic = 'force-dynamic';

export default async function WeatherLayersMapPage({
  searchParams,
}: {
  searchParams: Promise<{ lat?: string; lng?: string; zoom?: string }>;
}) {
  const params = await searchParams;
  const initialView = mapViewFromRecord(params);
  const staticObjects = weatherMapObjectsFromConfig();
  const unmappedRows = weatherMapInventoryUnmapped();
  return <WeatherScreen staticObjects={staticObjects} unmappedRows={unmappedRows} initialView={initialView} />;
}
