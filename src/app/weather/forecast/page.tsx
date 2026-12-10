import { Suspense } from 'react';
import Link from 'next/link';
import { WeatherLoading } from '@/components/mountain-weather/WeatherLoading';
import { BulletinsSection } from '@/components/mountain-weather/BulletinsSection';
import PageWrapper from '@/components/ui/PageWrapper';
import { HubPage } from '@/components/hub/Page';
import { Card } from '@/components/hub/Card';
import { Notice } from '@/components/hub/Notice';
import { ForecastTable } from '@/components/weather/ForecastTable';
import { PredictionTag } from '@/components/mountain-weather/ForecastPanel';
import { allMountainPlaces } from '@/lib/mountain-weather/places';
import { readOfficeBulletins } from '@/lib/mountain-weather/read-office-bulletins';
import type { BulletinOffice } from '@/lib/mountain-weather/bulletin-types';
import { loadAllPlaceForecasts } from '@/lib/weather-hub';
import { loadFailed } from '@/lib/load-error';
import { Switcher } from '@/components/hub/Switcher';
import { SaltwaterStationsTable } from '@/components/fishing/SaltwaterStationsTable';
import { COOPS_NE_TIDE_CATALOG } from '@/lib/fishing/coops-tide-catalog';

const WITH_GAUGE = COOPS_NE_TIDE_CATALOG.filter((station) => station.live?.includes('water_level')).length;

export const metadata = { title: 'Forecasts' };

export const dynamic = 'force-dynamic';

/** Forecast, not measurement: the NWS grid forecast for every place, and what each forecast office is saying. */
export default async function ForecastPage({ searchParams }: { searchParams: Promise<{ view?: string | string[] }> }) {
  const raw = (await searchParams).view;
  const view = (Array.isArray(raw) ? raw[0] : raw) === 'tides' ? 'tides' : 'weather';
  return (
    <PageWrapper>
      <HubPage title="Forecasts" width="4xl">
        <Switcher
          label="Kinds of forecast"
          value={view}
          items={[
            { id: 'weather', label: 'Weather', href: '/weather/forecast' },
            { id: 'tides', label: 'Tides', href: '/weather/forecast?view=tides' },
          ]}
          className="mb-4"
        />
        {view === 'tides' ? (
          <Card title="Tide tables">
            <p className="mb-3 text-sm text-ink-2">
              NOAA publishes predicted tides for every station below; each station&rsquo;s own page has its tide table and curve, labelled
              Predicted. {WITH_GAUGE} of them also have a live water-level gauge, which is also a station in{' '}
              <Link href="/weather/stations?kind=tides" className="font-bold underline">
                Stations
              </Link>
              . Sun and moon times for a place are on that place&rsquo;s Forecast tab.
            </p>
            <SaltwaterStationsTable total={COOPS_NE_TIDE_CATALOG.length} withGauge={WITH_GAUGE} />
          </Card>
        ) : (
          <>
        <p className="flex flex-wrap items-center gap-2 text-sm text-ink-2">
          <PredictionTag />
          <span>
            Predictions from the National Weather Service, not readings. For what stations are measuring right now, see{' '}
            <Link href="/weather/stations" className="font-bold underline">
              Stations
            </Link>
            .
          </span>
        </p>
        <Suspense fallback={<WeatherLoading label="Forecasts" />}>
          <ForecastsByPlace />
        </Suspense>
        <Suspense fallback={<WeatherLoading label="Forecaster discussions" />}>
          <ForecasterDiscussions />
        </Suspense>
          </>
        )}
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
      <p className="border-b border-hairline bg-surface-cream px-3.5 py-1.5 text-caption text-ink-2">
        Area Forecast Discussion (AFD) · National Weather Service · Forecaster-written pattern discussion
      </p>
      <p className="flex flex-wrap items-center gap-2 text-xs text-ink-2">
        <PredictionTag />
        <span>One discussion per National Weather Service office that covers these mountains.</span>
      </p>
      <div className="mt-3 space-y-3">
        {bundles.map((bundle) => (
          <BulletinsSection key={bundle.office} bundle={bundle} labeledByOffice />
        ))}
      </div>
    </Card>
  );
}