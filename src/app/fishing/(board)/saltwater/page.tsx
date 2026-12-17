import { Suspense } from 'react';
import { redirect } from 'next/navigation';
import { SaltwaterBoard } from '@/components/fishing/SaltwaterBoard';
import { SaltwaterBrowseShell } from '@/components/fishing/SaltwaterBrowseShell';
import { SaltwaterDirectoryMap } from '@/components/fishing/SaltwaterDirectoryMapLazy';
import PageWrapper from '@/components/ui/PageWrapper';
import { TideStationsPanel } from '@/components/weather/stations/TideStationsPanel';
import { parseSaltwaterCategoryView } from '@/lib/conditions/category-view';
import { stationFromParam, stationQueryParam } from '@/lib/fishing/saltwater-place';
import { readSaltwaterState } from '@/lib/fishing/saltwater-rows';

export const metadata = { title: 'Saltwater fishing' };

export const dynamic = 'force-dynamic';

export default async function SaltwaterPage({
  searchParams,
}: {
  searchParams: Promise<{ station?: string; state?: string; view?: string }>;
}) {
  const query = await searchParams;
  const station = stationFromParam(query.station);
  if (station) redirect(`/fishing/saltwater/station/${encodeURIComponent(stationQueryParam(station))}`);
  const state = readSaltwaterState(query.state);
  const view = parseSaltwaterCategoryView(query.view);

  const spotsPanel = view === 'spots' ? <SaltwaterBoard key={state} state={state} /> : null;
  const tidesPanel = view === 'tides' ? <TideStationsPanel /> : null;
  const mapPanel =
    view === 'map' ? (
      <Suspense fallback={null}>
        <SaltwaterDirectoryMap state={state} />
      </Suspense>
    ) : null;

  return (
    <PageWrapper>
      <SaltwaterBrowseShell
        view={view}
        state={state}
        spotsPanel={spotsPanel}
        tidesPanel={tidesPanel}
        mapPanel={mapPanel}
      />
    </PageWrapper>
  );
}