import { WeatherMapExplorer } from '@/components/weather/WeatherMapExplorer';
import { mapPageTitle } from '@/lib/maps/map-types';
import { weatherMapInventoryUnmapped } from '@/lib/map-object/weather-map-inventory';
import { weatherMapObjectsFromConfig } from '@/lib/map-object/weather';

export const metadata = { title: mapPageTitle('weather') };

export const dynamic = 'force-dynamic';

export default function WeatherLayersMapPage() {
  const staticObjects = weatherMapObjectsFromConfig();
  const unmappedRows = weatherMapInventoryUnmapped();
  return (
    <div className="map-bleed hub fixed inset-x-0 top-[var(--bar-h)] bottom-0 z-0 overflow-hidden">
      <WeatherMapExplorer staticObjects={staticObjects} unmappedRows={unmappedRows} />
    </div>
  );
}