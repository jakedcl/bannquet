import { Suspense } from 'react';
import { Card } from '@/components/hub/Card';
import { ListGroup, ListRow } from '@/components/hub/ListRow';
import { ExtremesReport } from '@/components/weather/ExtremesReport';
import { loadWeatherExtremes, type ExtremeReport } from '@/lib/weather-extremes';
import { loadFailed } from '@/lib/load-error';
import { ActiveAlertsSummary } from '@/components/conditions/tabs/AlertsTabPanel';
import { nowSubTabHref } from '@/lib/conditions/hub-paths';
import { SNOW_AVALANCHE_LABEL, WEATHER_RADAR_LABEL } from '@/lib/sections';

export async function NowOverviewPanel() {
  let report: ExtremeReport;
  try {
    report = await loadWeatherExtremes();
  } catch (err) {
    report = {
      success: false,
      stats: [],
      stations: [],
      attempted: 0,
      succeeded: 0,
      failed: 0,
      error: loadFailed('extremes', err, 'Live extremes did not load.'),
    };
  }

  return (
    <div className="space-y-4">
      <ExtremesReport report={report} compact />
      <Suspense fallback={null}>
        <ActiveAlertsSummary />
      </Suspense>
      <Card title="Quick links" padded={false}>
        <ListGroup bare>
          <ListRow href={nowSubTabHref('radar')} title={WEATHER_RADAR_LABEL} subtitle="Radar, satellite, lightning, and forecast maps" />
          <ListRow href={nowSubTabHref('snow')} title={SNOW_AVALANCHE_LABEL} subtitle="Snow maps, stations, and avalanche forecasts" />
        </ListGroup>
      </Card>
    </div>
  );
}