import { Suspense } from 'react';
import { redirect } from 'next/navigation';
import PageWrapper from '@/components/ui/PageWrapper';
import { HubPage } from '@/components/hub/Page';
import { DirectoryAsyncFallback } from '@/components/hub/DirectoryAsync';
import { ConditionsHubSwitcher } from '@/components/conditions/ConditionsHubSwitcher';
import { ConditionsAlertsStrip } from '@/components/conditions/ConditionsAlertsStrip';
import { ConditionsHubStripAndViewRow } from '@/components/conditions/ConditionsHubStripAndViewRow';
import { AlertsTabPanel } from '@/components/conditions/tabs/AlertsTabPanel';
import { RadarTabPanel } from '@/components/conditions/tabs/RadarTabPanel';
import { PlacesTabPanel } from '@/components/conditions/tabs/PlacesTabPanel';
import { StationsTabPanel } from '@/components/conditions/tabs/StationsTabPanel';
import { WebcamsTabPanel } from '@/components/conditions/tabs/WebcamsTabPanel';
import { conditionsHubTitle, parseConditionsTab } from '@/lib/conditions/hub-query';
import { conditionsTabHref } from '@/lib/conditions/hub-paths';
import { isRegionCode } from '@/lib/regions';
import { mountainWeatherPath } from '@/lib/mountain-weather/slugs';
import type { MountainStateCode } from '@/lib/mountain-weather/slugs';

export const dynamic = 'force-dynamic';

export async function ConditionsHubPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const rawTab = Array.isArray(params.tab) ? params.tab[0] : params.tab;
  const legacyNow = Array.isArray(params.now) ? params.now[0] : params.now;

  if (rawTab === 'snow' || legacyNow === 'snow') {
    const q = new URLSearchParams();
    q.set('tab', 'alerts');
    q.set('category', 'avalanche');
    for (const key of ['display', 'where', 'q'] as const) {
      const value = params[key];
      const first = Array.isArray(value) ? value[0] : value;
      if (first != null && first !== '' && first !== 'all') q.set(key, first);
    }
    redirect(`/?${q.toString()}`);
  }

  if (legacyNow === 'alerts' || legacyNow === 'radar' || rawTab === 'now') {
    const q = new URLSearchParams();
    if (legacyNow === 'alerts') q.set('tab', 'alerts');
    else if (legacyNow === 'radar') q.set('tab', 'radar');
    else if (rawTab === 'now') {
      /* stations default */
    } else if (rawTab && rawTab !== 'stations') q.set('tab', rawTab === 'now' ? 'stations' : rawTab);
    for (const key of ['type', 'kind', 'state', 'region', 'view', 'display', 'where', 'category', 'q'] as const) {
      const value = params[key];
      const first = Array.isArray(value) ? value[0] : value;
      if (first != null && first !== '' && first !== 'all') q.set(key, first);
    }
    redirect(q.size ? `/?${q.toString()}` : '/');
  }

  const tab = parseConditionsTab(params.tab);
  if (rawTab && rawTab !== tab && rawTab !== 'stations') {
    const { state, view } = params;
    if (state && isRegionCode(typeof state === 'string' ? state : state[0])) {
      const code = (Array.isArray(state) ? state[0] : state) as MountainStateCode;
      redirect(mountainWeatherPath(code));
    }
    if (view) {
      const raw = Array.isArray(view) ? view[0] : view;
      if (raw === 'map' || raw === 'list') {
        redirect(conditionsTabHref('places', { view: raw === 'map' ? 'map' : undefined }));
      }
    }
  }

  const subtitle =
    tab === 'places'
      ? 'Mountains, rivers, and coast in one directory.'
      : tab === 'stations'
        ? 'Weather, river, and tide stations.'
        : tab === 'webcams'
          ? 'Live mountain and town cameras.'
          : tab === 'radar'
            ? 'Radar, satellite, lightning, and forecast graphics.'
            : 'Weather alerts from the National Weather Service and regional avalanche centers.';

  return (
    <PageWrapper>
      <HubPage
        title={tab === 'stations' ? 'Conditions' : conditionsHubTitle(tab)}
        subtitle={subtitle}
        width={tab === 'places' ? '5xl' : '4xl'}
        heroLayout="split"
        trailing={
          <div className="md:hidden">
            <ConditionsHubSwitcher value={tab} />
          </div>
        }
      >
        <div className="hidden md:block mb-4">
          <ConditionsHubSwitcher value={tab} />
        </div>
        {tab !== 'alerts' ? (
          <ConditionsHubStripAndViewRow
            tab={tab}
            search={params}
            strip={
              <Suspense fallback={null}>
                <ConditionsAlertsStrip />
              </Suspense>
            }
          />
        ) : null}
        {tab === 'stations' ? (
          <Suspense fallback={<DirectoryAsyncFallback label="Stations" />}>
            <StationsTabPanel kind={params.kind} display={params.display} />
          </Suspense>
        ) : null}

        {tab === 'places' ? (
          <Suspense fallback={<DirectoryAsyncFallback label="Places" />}>
            <PlacesTabPanel search={params} />
          </Suspense>
        ) : null}

        {tab === 'webcams' ? (
          <Suspense fallback={<DirectoryAsyncFallback label="Webcams" />}>
            <WebcamsTabPanel display={params.display} />
          </Suspense>
        ) : null}

        {tab === 'radar' ? (
          <Suspense fallback={<DirectoryAsyncFallback label="Radar" />}>
            <RadarTabPanel />
          </Suspense>
        ) : null}

        {tab === 'alerts' ? (
          <Suspense fallback={<DirectoryAsyncFallback label="Alerts" />}>
            <AlertsTabPanel display={params.display} category={params.category} />
          </Suspense>
        ) : null}
      </HubPage>
    </PageWrapper>
  );
}