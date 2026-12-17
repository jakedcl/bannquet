import { Card } from '@/components/hub/Card';
import { RiverStationsTable } from '@/components/weather/WaterStationsTable';
import { loadRiverStationPanelRows } from '@/lib/mountain-weather/stations-panel-data';

export async function RiverStationsPanel({ intro = true }: { intro?: boolean }) {
  const { rows, error } = await loadRiverStationPanelRows();
  return (
    <Card title={`River gauges (${rows.length})`}>
      {intro ? (
        <p className="text-xs text-ink-2">
          US Geological Survey gauges on mountain and fishing streams. Each number is the gauge&rsquo;s own latest
          reading; open one for its history.
        </p>
      ) : null}
      {error ? <p className="text-sm font-bold">{error}</p> : <RiverStationsTable rows={rows} />}
    </Card>
  );
}