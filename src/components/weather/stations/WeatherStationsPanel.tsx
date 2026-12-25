import { Card } from '@/components/hub/Card';
import { Notice } from '@/components/hub/Notice';
import { StationsReport } from '@/components/weather/StationsReport';
import { CatalogUnavailableError } from '@/lib/catalog/load';
import { loadFailed } from '@/lib/load-error';
import { loadWeatherExtremes } from '@/lib/weather-extremes';

export async function WeatherStationsPanel({ initialKind }: { initialKind?: string }) {
  let report: Awaited<ReturnType<typeof loadWeatherExtremes>> | null = null;
  let error: string | null = null;
  try {
    report = await loadWeatherExtremes();
  } catch (err) {
    error =
      err instanceof CatalogUnavailableError
        ? err.message
        : loadFailed('stations', err, 'The stations did not load. Try again in a minute.');
  }

  if (error || !report) {
    return (
      <Card title="Stations">
        <p className="text-sm font-bold">{error ?? 'The stations did not load.'}</p>
      </Card>
    );
  }

  if (!report.stations.length && report.error) {
    return <Notice tone="warn">{report.error}</Notice>;
  }

  return <StationsReport report={report} initialKind={initialKind} />;
}