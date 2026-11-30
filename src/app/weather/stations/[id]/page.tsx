import { Suspense } from 'react';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { WeatherLoading } from '@/components/mountain-weather/WeatherLoading';
import PageWrapper from '@/components/ui/PageWrapper';
import { HubPage } from '@/components/hub/Page';
import { StationView } from '@/components/weather/StationView';
import { findStation } from '@/lib/mountain-weather/station-directory';
import { loadStationPage } from '@/lib/mountain-weather/station-snapshot';

export const dynamic = 'force-dynamic';

type Params = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const entry = findStation((await params).id);
  return { title: entry ? entry.name : 'Station' };
}

export default async function StationPage({ params }: Params) {
  const entry = findStation(decodeURIComponent((await params).id));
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
  const entry = findStation(id);
  if (!entry) return null;
  const data = await loadStationPage(entry);
  return <StationView data={data} />;
}
