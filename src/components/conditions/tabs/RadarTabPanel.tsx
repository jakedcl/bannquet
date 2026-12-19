import { MapsSection } from '@/components/mountain-weather/MapsSection';
import { readMapsHub } from '@/lib/mountain-weather/read-place-maps';
import { placeCount } from '@/lib/mountain-weather/places';

export async function RadarTabPanel() {
  const [hub, count] = await Promise.all([readMapsHub(), placeCount()]);
  return (
    <>
      <p className="mb-4 text-sm text-ink-2">
        Northeast radar, satellite, lightning, and forecast map graphics — each labelled with source and last update (ET).
        Every place&apos;s Radar tab uses these maps with its nearest site first ({count} forecast places).
      </p>
      <MapsSection data={hub} />
    </>
  );
}