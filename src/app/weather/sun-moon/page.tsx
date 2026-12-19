import { Suspense } from 'react';
import PageWrapper from '@/components/ui/PageWrapper';
import { HubPage } from '@/components/hub/Page';
import { Card } from '@/components/hub/Card';
import { SunMoonTable } from '@/components/weather/SunMoonTable';
import { WeatherLoading } from '@/components/mountain-weather/WeatherLoading';
import { allMountainPlaces } from '@/lib/mountain-weather/places';
import { placeHref } from '@/lib/mountain-weather/slugs';
import { readUsnoRsttOneDay } from '@/lib/mountain-weather/readers/usno-rstt-oneday';
import { USNO_API_TWILIGHT_NOTE, USNO_HORIZON_NOTE } from '@/lib/mountain-weather/read-place-sky';
import { sunMoonFromDay, type SunMoonRow } from '@/lib/mountain-weather/sun-moon-rows';
import { usnoEtDatesThrough } from '@/lib/mountain-weather/usno-dates';

export const metadata = { title: 'Sun and moon' };

export const dynamic = 'force-dynamic';

export default function SunMoonPage() {
  return (
    <PageWrapper>
      <HubPage title="Sun and moon" eyebrow="Conditions" width="4xl">
        <Suspense fallback={<WeatherLoading label="Sun and moon" />}>
          <SunAndMoon />
        </Suspense>
      </HubPage>
    </PageWrapper>
  );
}

async function SunAndMoon() {
  const places = (await allMountainPlaces()).filter((place) => !place.isBase);
  const today = usnoEtDatesThrough(new Date(), 1)[0];
  const rows: SunMoonRow[] = [];
  let next = 0;
  async function worker() {
    while (next < places.length) {
      const place = places[next++];
      const result = await readUsnoRsttOneDay(today, place.lat, place.lng);
      if (result.status !== 'ok' || !result.data) continue;
      rows.push(
        sunMoonFromDay(
          {
            id: place.id,
            name: place.name,
            href: placeHref(place.id),
            state: place.state,
            sectionTitle: place.sectionTitle,
          },
          result.data,
        ),
      );
    }
  }
  await Promise.all(Array.from({ length: 6 }, worker));
  return (
    <Card title={`Today (${rows.length} mountains)`} padded={false}>
      <p className="border-b border-hairline bg-surface-cream px-3.5 py-2 text-caption text-ink-2">
        {USNO_HORIZON_NOTE} {USNO_API_TWILIGHT_NOTE}
      </p>
      {rows.length === 0 ? (
        <p className="px-3.5 py-4 text-sm">The Naval Observatory did not answer. Try again in a minute.</p>
      ) : (
        <SunMoonTable rows={rows} />
      )}
    </Card>
  );
}