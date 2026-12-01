import { Suspense } from 'react';
import Link from 'next/link';
import { WeatherLoading } from '@/components/mountain-weather/WeatherLoading';
import { BulletinsSection } from '@/components/mountain-weather/BulletinsSection';
import PageWrapper from '@/components/ui/PageWrapper';
import { HubPage } from '@/components/hub/Page';
import { Card } from '@/components/hub/Card';
import { Notice } from '@/components/hub/Notice';
import { ForecastTable } from '@/components/weather/ForecastTable';
import { allMountainPlaces } from '@/lib/mountain-weather/places';
import { readOfficeBulletins } from '@/lib/mountain-weather/read-office-bulletins';
import type { BulletinOffice } from '@/lib/mountain-weather/bulletin-types';
import { loadAllPlaceForecasts } from '@/lib/weather-hub';
import { loadFailed } from '@/lib/load-error';

export const metadata = { title: 'Forecasts' };

export const dynamic = 'force-dynamic';

/** Forecast, not measurement: the NWS grid forecast for every place, and what each forecast office is saying. */
export default function ForecastPage() {
  return (
    <PageWrapper>
      <HubPage title="Forecasts" width="4xl">
        <p className="text-sm text-ink-2">
          Predictions from the National Weather Service, not readings. For what stations are measuring right now, see{' '}
          <Link href="/weather/stations" className="font-bold underline">
            Stations
          </Link>
          .
        </p>
        <Suspense fallback={<WeatherLoading label="Forecasts" />}>
          <ForecastsByPlace />
        </Suspense>
        <Suspense fallback={<WeatherLoading label="Forecaster discussions" />}>
          <ForecasterDiscussions />
        </Suspense>
      </HubPage>
    </PageWrapper>
  );
}

async function ForecastsByPlace() {
  let rows: Awaited<ReturnType<typeof loadAllPlaceForecasts>> | null = null;
  let error: string | null = null;
  try {
    rows = await loadAllPlaceForecasts();
  } catch (err) {
    error = loadFailed('forecasts', err, 'The place forecasts did not load. Try again in a minute.');
  }
  if (error || !rows) return <Notice>{error ?? 'The place forecasts did not load.'}</Notice>;
  return (
    <Card title="Forecast for every place" padded={false}>
      <ForecastTable rows={rows} />
    </Card>
  );
}

async function ForecasterDiscussions() {
  const offices = [...new Set(allMountainPlaces().map((place) => place.office))] as BulletinOffice[];
  const bundles = await Promise.all(offices.sort().map((office) => readOfficeBulletins(office)));
  return (
    <Card title="What the forecasters are thinking">
      <p className="text-xs text-ink-2">
        One discussion per National Weather Service office that covers these mountains, written by the forecasters
        themselves.
      </p>
      <div className="mt-3 space-y-3">
        {bundles.map((bundle) => (
          <BulletinsSection key={bundle.office} bundle={bundle} labeledByOffice />
        ))}
      </div>
    </Card>
  );
}