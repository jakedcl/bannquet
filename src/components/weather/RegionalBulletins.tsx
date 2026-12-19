import { Suspense } from 'react';
import { BulletinsSection } from '@/components/mountain-weather/BulletinsSection';
import { WeatherLoading } from '@/components/mountain-weather/WeatherLoading';
import { Card } from '@/components/hub/Card';
import { allMountainPlaces } from '@/lib/mountain-weather/places';
import { readOfficeBulletins } from '@/lib/mountain-weather/read-office-bulletins';
import type { BulletinOffice } from '@/lib/mountain-weather/bulletin-types';

/** Regional NWS Area Forecast Discussions (AFD) for every office in the catalog. */
export async function RegionalBulletins() {
  const offices = [...new Set((await allMountainPlaces()).map((place) => place.office))] as BulletinOffice[];
  const bundles = await Promise.all(offices.sort().map((office) => readOfficeBulletins(office)));
  return (
    <section id="bulletins" className="scroll-mt-24 space-y-3">
      <h2 className="font-heading text-lg uppercase">Regional bulletins</h2>
      <Card title="What the forecasters are thinking">
        <p className="border-b border-hairline bg-surface-cream px-3.5 py-1.5 text-caption text-ink-2">
          Area Forecast Discussion (AFD) · National Weather Service · Forecaster-written pattern discussion
        </p>
        <p className="text-xs text-ink-2">
          One discussion per National Weather Service office that covers these mountains.
        </p>
        <div className="mt-3 space-y-3">
          {bundles.map((bundle) => (
            <BulletinsSection key={bundle.office} bundle={bundle} labeledByOffice />
          ))}
        </div>
      </Card>
    </section>
  );
}

export function RegionalBulletinsSection() {
  return (
    <Suspense fallback={<WeatherLoading label="Regional bulletins" />}>
      <RegionalBulletins />
    </Suspense>
  );
}