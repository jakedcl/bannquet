import { Suspense } from 'react';
import { WeatherLoading } from '@/components/mountain-weather/WeatherLoading';
import PageWrapper from '@/components/ui/PageWrapper';
import { Card } from '@/components/hub/Card';
import { StationsReport } from '@/components/weather/StationsReport';
import { loadWeatherExtremes } from '@/lib/weather-extremes';
import { loadFailed } from '@/lib/load-error';
import { HubPage } from '@/components/hub/Page';

export const metadata = { title: 'Stations' };

export const dynamic = 'force-dynamic';

export default async function StationsPage() {
  return (
    <PageWrapper>
      <HubPage title="Stations" width="4xl">
        <Suspense fallback={<WeatherLoading label="Stations" />}>
          <LiveStations />
        </Suspense>
      </HubPage>
    </PageWrapper>
  );
}

async function LiveStations() {
  let report: Awaited<ReturnType<typeof loadWeatherExtremes>> | null = null;
  let error: string | null = null;
  try {
    report = await loadWeatherExtremes();
  } catch (err) {
    error = loadFailed('stations', err, 'The stations did not load. Try again in a minute.');
  }

  return error || !report ? (
    <Card title="Stations">
      <p className="text-sm font-bold">{error ?? 'The stations did not load.'}</p>
    </Card>
  ) : (
    <StationsReport report={report} />
  );
}
