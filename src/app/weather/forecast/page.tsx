import { permanentRedirect } from 'next/navigation';
import { Suspense } from 'react';
import { WeatherLoading } from '@/components/mountain-weather/WeatherLoading';
import PageWrapper from '@/components/ui/PageWrapper';
import { HubPage } from '@/components/hub/Page';
import { Card } from '@/components/hub/Card';
import { SunMoonTable } from '@/components/weather/SunMoonTable';
import { SaltwaterStationsTable } from '@/components/fishing/SaltwaterStationsTable';
import { allMountainPlaces } from '@/lib/mountain-weather/places';
import { placeHref } from '@/lib/mountain-weather/slugs';
import { readUsnoRsttOneDay } from '@/lib/mountain-weather/readers/usno-rstt-oneday';
import { USNO_API_TWILIGHT_NOTE, USNO_HORIZON_NOTE } from '@/lib/mountain-weather/read-place-sky';
import { sunMoonFromDay, type SunMoonRow } from '@/lib/mountain-weather/sun-moon-rows';
import { usnoEtDatesThrough } from '@/lib/mountain-weather/usno-dates';
import { COOPS_NE_TIDE_CATALOG } from '@/lib/fishing/coops-tide-catalog';
import Link from 'next/link';
import { Switcher } from '@/components/hub/Switcher';

export const metadata = { title: 'Forecasts' };

export const dynamic = 'force-dynamic';

const WITH_GAUGE = COOPS_NE_TIDE_CATALOG.filter((station) => station.live?.includes('water_level')).length;

/** Legacy `/weather/forecast`: weather tab → alerts bulletins; sun and tides stay here. */
export default async function ForecastPage({ searchParams }: { searchParams: Promise<{ view?: string | string[] }> }) {
  const raw = (await searchParams).view;
  const viewParam = Array.isArray(raw) ? raw[0] : raw;
  const view = viewParam === 'tides' ? 'tides' : viewParam === 'sun' ? 'sun' : 'weather';
  if (view === 'weather') permanentRedirect('/weather/alerts#bulletins');

  return (
    <PageWrapper>
      <HubPage title="Forecasts" width="4xl">
        <Switcher
          label="Kinds of forecast"
          value={view}
          items={[
            { id: 'sun', label: 'Sun and moon', href: '/weather/forecast?view=sun', icon: 'sun' },
            { id: 'tides', label: 'Tides', href: '/weather/forecast?view=tides', icon: 'tide' },
          ]}
          className="mb-4"
        />
        {view === 'sun' ? (
          <Suspense fallback={<WeatherLoading label="Sun and moon" />}>
            <SunAndMoon />
          </Suspense>
        ) : (
          <Card title="Tide tables">
            <p className="mb-3 text-sm text-ink-2">
              NOAA publishes predicted tides for every station below; each station&rsquo;s own page has its tide table and curve, labelled
              Predicted. {WITH_GAUGE} of them also have a live water-level gauge, which is also a station in{' '}
              <Link href="/weather/stations?kind=tides" className="font-bold underline">
                Stations
              </Link>
              .
            </p>
            <SaltwaterStationsTable total={COOPS_NE_TIDE_CATALOG.length} withGauge={WITH_GAUGE} />
          </Card>
        )}
      </HubPage>
    </PageWrapper>
  );
}

async function SunAndMoon() {
  const places = allMountainPlaces().filter((place) => !place.isBase);
  const today = usnoEtDatesThrough(new Date(), 1)[0];
  const rows: SunMoonRow[] = [];
  let next = 0;
  async function worker() {
    while (next < places.length) {
      const place = places[next++];
      const result = await readUsnoRsttOneDay(today, place.lat, place.lng);
      if (result.status !== 'ok' || !result.data) continue;
      rows.push(sunMoonFromDay({
        id: place.id,
        name: place.name,
        href: placeHref(place.id),
        state: place.state,
        sectionTitle: place.sectionTitle,
      }, result.data));
    }
  }
  await Promise.all(Array.from({ length: 6 }, worker));
  return (
    <Card title={`Sun and moon today (${rows.length} mountains)`} padded={false}>
      <p className="border-b border-hairline bg-surface-cream px-3.5 py-2 text-caption text-ink-2">
        {USNO_HORIZON_NOTE} {USNO_API_TWILIGHT_NOTE}
      </p>
      {rows.length === 0 ? <p className="px-3.5 py-4 text-sm">The Naval Observatory did not answer. Try again in a minute.</p> : <SunMoonTable rows={rows} />}
    </Card>
  );
}