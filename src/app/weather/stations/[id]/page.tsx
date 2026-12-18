import { Suspense } from 'react';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { WeatherLoading } from '@/components/mountain-weather/WeatherLoading';
import PageWrapper from '@/components/ui/PageWrapper';
import { HubPage } from '@/components/hub/Page';
import { StationView } from '@/components/weather/StationView';
import { stationForPageParam } from '@/lib/mountain-weather/station-page-route';
import { loadStationPage } from '@/lib/mountain-weather/station-snapshot';
import { loadMountainConditionsReport } from '@/lib/mountain-weather/measured-conditions';
import { notReportingReasonFor } from '@/lib/mountain-weather/not-reporting';
import { readStoredStation } from '@/lib/mountain-weather/station-store';
import { stationLocation } from '@/lib/mountain-weather/station-locations';
import { PageMapPreview } from '@/components/map/PageMapPreview';
import { weatherPreviewPins } from '@/lib/maps/page-preview.server';

export const dynamic = 'force-dynamic';

type Params = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const entry = await stationForPageParam((await params).id);
  if (!entry) notFound();
  return { title: entry.name };
}

export default async function StationPage({ params }: Params) {
  const entry = await stationForPageParam((await params).id);
  if (!entry) notFound();
  return (
    <PageWrapper>
      <HubPage eyebrow="Weather station" title={entry.name} width="4xl">
        <Suspense fallback={<WeatherLoading label="Station" />}>
          <Loaded id={entry.id} />
        </Suspense>
      </HubPage>
    </PageWrapper>
  );
}

async function Loaded({ id }: { id: string }) {
  const entry = await stationForPageParam(id);
  if (!entry) notFound();
  // Observers are always listed (never "not reporting"), so only the other sources are checked against the live list.
  const [data, notReportingReason] = await Promise.all([
    loadStationPage(entry),
    entry.source === 'OBSERVER'
      ? Promise.resolve(null)
      : loadMountainConditionsReport({ only: new Set([entry.id]) })
          .then((report) => notReportingReasonFor(report.notReporting, entry.id))
          .catch(() => null),
  ]);
  // When the source sent nothing usable, show the station's last saved reading (if any, within 12 hours), labelled as such.
  const stored = data.error && !data.parsed ? await readStoredStation(entry.id) : null;
  const location = await stationLocation(entry.id);
  return (
    <>
      <StationView data={data} notReportingReason={notReportingReason} stored={stored} />
      {location ? (
        <PageMapPreview
          mapId="weather"
          lat={location.lat}
          lng={location.lon}
          label={entry.name}
          pins={await weatherPreviewPins(location.lat, location.lon)}
        />
      ) : null}
    </>
  );
}