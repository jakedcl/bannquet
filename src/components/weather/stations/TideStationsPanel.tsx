import { Card } from '@/components/hub/Card';
import { TideStationsTable } from '@/components/weather/WaterStationsTable';
import { tideStationRowsCatalog } from '@/lib/mountain-weather/water-stations.server';

export async function TideStationsPanel({ intro = true }: { intro?: boolean }) {
  const rows = await tideStationRowsCatalog();
  return (
    <Card title={`Tide stations (${rows.length})`}>
      {intro ? (
        <p className="text-xs text-ink-2">
          NOAA tide stations that have an instrument of their own. Open one for its live water level, wind and water
          temperature. Stations that only publish predicted tides are tide tables, not measurements.
        </p>
      ) : null}
      <TideStationsTable rows={rows} />
    </Card>
  );
}