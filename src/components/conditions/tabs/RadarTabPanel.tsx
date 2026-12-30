import { MapsSection } from '@/components/mountain-weather/MapsSection';
import { readMapsHub } from '@/lib/mountain-weather/read-place-maps';
import { placeCount } from '@/lib/mountain-weather/places';

export async function RadarTabPanel() {
  const [hub, count] = await Promise.all([readMapsHub(), placeCount()]);
  return (
    <>
      <p className="mb-4 text-sm text-ink-2">
        Radar and snow maps first. Forecast, satellite and lightning maps are under{' '}
        <span className="font-bold">More maps</span>. Each of the {count} mountain pages also shows its closest radar.
      </p>
      <MapsSection data={hub} />
    </>
  );
}