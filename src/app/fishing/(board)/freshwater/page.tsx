import { Suspense } from 'react';
import { FreshwaterBoardLoader } from '@/components/fishing/FreshwaterBoardLoader';
import { FreshwaterBrowseShell } from '@/components/fishing/FreshwaterBrowseShell';
import { FreshwaterDirectoryMap } from '@/components/fishing/FreshwaterDirectoryMapLazy';
import PageWrapper from '@/components/ui/PageWrapper';
import { WeatherLoading } from '@/components/mountain-weather/WeatherLoading';
import { RiverStationsPanel } from '@/components/weather/stations/RiverStationsPanel';
import { parseFreshwaterCategoryView } from '@/lib/conditions/category-view';
import {
  readFreshwaterState,
  readFreshwaterTab,
} from '@/lib/fishing/freshwater-states';

export const metadata = { title: 'Freshwater fishing' };

export const dynamic = 'force-dynamic';

export default async function FreshwaterPage({
  searchParams,
}: {
  searchParams: Promise<{ state?: string; tab?: string; view?: string }>;
}) {
  const query = await searchParams;
  const state = readFreshwaterState(query.state);
  const tab = readFreshwaterTab(query.tab);
  const view = parseFreshwaterCategoryView(query.view);

  const spotsPanel =
    view === 'spots' ? <FreshwaterBoardLoader key={`${state}-${tab}`} state={state} tab={tab} /> : null;
  const gaugesPanel =
    view === 'gauges' ? (
      <Suspense fallback={<WeatherLoading label="River gauges" />}>
        <RiverStationsPanel />
      </Suspense>
    ) : null;
  const mapPanel =
    view === 'map' ? (
      <Suspense fallback={null}>
        <FreshwaterDirectoryMap state={state} tab={tab} />
      </Suspense>
    ) : null;

  return (
    <PageWrapper>
      <FreshwaterBrowseShell
        view={view}
        state={state}
        tab={tab}
        spotsPanel={spotsPanel}
        gaugesPanel={gaugesPanel}
        mapPanel={mapPanel}
      />
    </PageWrapper>
  );
}