import { Suspense } from 'react';
import { WeatherLoading } from '@/components/mountain-weather/WeatherLoading';
import PageWrapper from '@/components/ui/PageWrapper';
import { Card } from '@/components/hub/Card';
import { ExtremesReport } from '@/components/weather/ExtremesReport';
import { loadWeatherExtremes } from '@/lib/weather-extremes';
import { loadFailed } from '@/lib/load-error';
import { HubPage } from '@/components/hub/Page';

export const metadata = { title: 'Extremes' };

export const dynamic = 'force-dynamic';

export default async function ExtremesPage() {
  return (
    <PageWrapper>
      <HubPage title="Extremes" width="4xl">
        <Suspense fallback={<WeatherLoading label="Live extremes" />}>
          <LiveExtremes />
        </Suspense>
      </HubPage>
    </PageWrapper>
  );
}

async function LiveExtremes() {
  let report: Awaited<ReturnType<typeof loadWeatherExtremes>> | null = null;
  let error: string | null = null;
  try {
    report = await loadWeatherExtremes();
  } catch (err) {
    error = loadFailed('extremes', err, 'The live extremes did not load. Try again in a minute.');
  }

  return error || !report ? (
    <Card title="Live extremes right now">
      <p className="text-sm font-bold">{error ?? 'The live extremes did not load.'}</p>
    </Card>
  ) : (
    <ExtremesReport report={report} />
  );
}
