import { MapsSection } from '@/components/mountain-weather/MapsSection';
import { readMapsHub } from '@/lib/mountain-weather/read-place-maps';
import { placeCount } from '@/lib/mountain-weather/places';

export async function RadarTabPanel() {
  const [hub, count] = await Promise.all([readMapsHub(), placeCount()]);
  return (
    <>
      <p className="mb-4 text-sm text-ink-2">
        Live NWS radar, Northeast forecast graphics, and snowfall maps up front — extra satellite, winter, and marine
        products are under <span className="font-bold">More maps</span>. Every place&apos;s Radar tab leads with its
        nearest WSR-88D site ({count} forecast places).
      </p>
      <MapsSection data={hub} />
    </>
  );
}