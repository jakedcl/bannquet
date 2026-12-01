import { Suspense } from 'react';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { WeatherLoading } from '@/components/mountain-weather/WeatherLoading';
import PageWrapper from '@/components/ui/PageWrapper';
import { HubPage } from '@/components/hub/Page';
import { StationView } from '@/components/weather/StationView';
import { stationForPageParam } from '@/lib/mountain-weather/station-page-route';
import { loadStationPage } from '@/lib/mountain-weather/station-snapshot';

export const dynamic = 'force-dynamic';

type Params = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const entry = stationForPageParam((await params).id);
  if (!entry) notFound();
  return { title: entry.name };
}

export default async function StationPage({ params }: Params) {
  const entry = stationForPageParam((await params).id);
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
  const entry = stationForPageParam(id);
  if (!entry) notFound();
  const data = await loadStationPage(entry);
  return <StationView data={data} />;
}