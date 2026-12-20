import { Suspense } from 'react';
import { redirect } from 'next/navigation';
import PageWrapper from '@/components/ui/PageWrapper';
import { HubPage } from '@/components/hub/Page';
import { DirectoryAsyncFallback } from '@/components/hub/DirectoryAsync';
import { ConditionsHubSwitcher } from '@/components/conditions/ConditionsHubSwitcher';
import { NowSubSwitcher } from '@/components/conditions/NowSubSwitcher';
import { NowOverviewPanel } from '@/components/conditions/tabs/NowOverviewPanel';
import { AlertsTabPanel } from '@/components/conditions/tabs/AlertsTabPanel';
import { RadarTabPanel } from '@/components/conditions/tabs/RadarTabPanel';
import { SnowTabPanel } from '@/components/conditions/tabs/SnowTabPanel';
import { PlacesTabPanel } from '@/components/conditions/tabs/PlacesTabPanel';
import { StationsTabPanel } from '@/components/conditions/tabs/StationsTabPanel';
import { WebcamsTabPanel } from '@/components/conditions/tabs/WebcamsTabPanel';
import { conditionsHubTitle, parseConditionsTab, parseNowSubTab } from '@/lib/conditions/hub-query';
import { isRegionCode } from '@/lib/regions';
import { mountainWeatherPath } from '@/lib/mountain-weather/slugs';
import type { MountainStateCode } from '@/lib/mountain-weather/slugs';

export const metadata = { title: 'Conditions' };

export const dynamic = 'force-dynamic';

export default async function ConditionsHubPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const rawTab = Array.isArray(params.tab) ? params.tab[0] : params.tab;
  const tab = parseConditionsTab(params.tab);
  // Canonical tab URLs have their own state and view filters.
  if (rawTab !== tab) {
    const { state, view } = params;
    if (state && isRegionCode(typeof state === 'string' ? state : state[0])) {
      const code = (Array.isArray(state) ? state[0] : state) as MountainStateCode;
      redirect(mountainWeatherPath(code));
    }
    if (view) {
      const raw = Array.isArray(view) ? view[0] : view;
      if (raw === 'map' || raw === 'list') {
        const q = new URLSearchParams();
        q.set('tab', 'places');
        if (raw === 'map') q.set('view', 'map');
        redirect(`/weather?${q.toString()}`);
      }
    }
  }

  const nowSub = parseNowSubTab(params.now);

  const subtitle =
    tab === 'now'
      ? 'Regional overview, alerts, radar, and snow.'
      : tab === 'places'
        ? 'Mountains, rivers, and coast in one directory.'
        : tab === 'stations'
          ? 'Weather, river, and tide stations.'
          : 'Live mountain and town cameras.';

  return (
    <PageWrapper>
      <HubPage
        title={conditionsHubTitle(tab)}
        subtitle={subtitle}
        width={tab === 'places' ? '5xl' : '4xl'}
        heroLayout="split"
        trailing={
          <div className="md:hidden">
            <ConditionsHubSwitcher value={tab} />
          </div>
        }
      >
        {tab === 'now' ? (
          <>
            <NowSubSwitcher value={nowSub} />
            {nowSub === 'overview' ? (
              <Suspense fallback={<DirectoryAsyncFallback label="Overview" />}>
                <NowOverviewPanel />
              </Suspense>
            ) : null}
            {nowSub === 'alerts' ? (
              <Suspense fallback={<DirectoryAsyncFallback label="Alerts" />}>
                <AlertsTabPanel where={params.where} />
              </Suspense>
            ) : null}
            {nowSub === 'radar' ? (
              <Suspense fallback={<DirectoryAsyncFallback label="Radar" />}>
                <RadarTabPanel />
              </Suspense>
            ) : null}
            {nowSub === 'snow' ? (
              <Suspense fallback={<DirectoryAsyncFallback label="Snow" />}>
                <SnowTabPanel />
              </Suspense>
            ) : null}
          </>
        ) : null}

        {tab === 'places' ? (
          <Suspense fallback={<DirectoryAsyncFallback label="Places" />}>
            <PlacesTabPanel search={params} />
          </Suspense>
        ) : null}

        {tab === 'stations' ? (
          <Suspense fallback={<DirectoryAsyncFallback label="Stations" />}>
            <StationsTabPanel kind={params.kind} display={params.display} />
          </Suspense>
        ) : null}

        {tab === 'webcams' ? (
          <Suspense fallback={<DirectoryAsyncFallback label="Webcams" />}>
            <WebcamsTabPanel display={params.display} />
          </Suspense>
        ) : null}
      </HubPage>
    </PageWrapper>
  );
}