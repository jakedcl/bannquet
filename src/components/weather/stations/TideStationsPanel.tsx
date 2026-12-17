import { Card } from '@/components/hub/Card';
import { TideStationsTable } from '@/components/weather/WaterStationsTable';
import { tideStationRows } from '@/lib/mountain-weather/water-stations';

export function TideStationsPanel({ intro = true }: { intro?: boolean }) {
  const rows = tideStationRows();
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