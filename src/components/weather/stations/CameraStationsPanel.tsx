import { Card } from '@/components/hub/Card';
import { CameraStationsTable } from '@/components/weather/WaterStationsTable';
import { cameraStationRows } from '@/lib/mountain-weather/water-stations';
import { standaloneCameraDefs } from '@/lib/mountain-weather/stations-panel-data';
import { webcamPagePath } from '@/lib/mountain-weather/webcams';

export async function CameraStationsPanel({ intro = true }: { intro?: boolean }) {
  const rows = cameraStationRows(await standaloneCameraDefs(), webcamPagePath);
  return (
    <Card title={`Cameras (${rows.length})`}>
      {intro ? (
        <p className="text-xs text-ink-2">
          Cameras with no weather station of their own. Each is named for what it shows and who runs it. A camera mounted
          at a weather station (the four New York Mesonet site cameras) is on that station&rsquo;s row in Weather.
        </p>
      ) : null}
      <CameraStationsTable rows={rows} />
    </Card>
  );
}