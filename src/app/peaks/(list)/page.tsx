import { Suspense } from 'react';
import { Notice } from '@/components/hub/Notice';
import { DirectoryAsyncFallback } from '@/components/hub/DirectoryAsync';
import PageWrapper from '@/components/ui/PageWrapper';
import { MountainsBrowseShell } from '@/components/mountains/MountainsBrowseShell';
import type { MountainTableRow } from '@/components/mountains/MountainsTable';
import { CameraStationsPanel } from '@/components/weather/stations/CameraStationsPanel';
import { WeatherStationsPanel } from '@/components/weather/stations/WeatherStationsPanel';
import { getViewer } from '@/app/sign-in/actions';
import { viewerCanContribute } from '@/lib/membership';
import { listMemberPeakRows, peakHikerCounts } from '@/lib/summits';
import { isDatabaseConfigured } from '@/db';
import { loadFailed } from '@/lib/load-error';
import { mountainTableRows } from '@/lib/mountains-page-rows';
import { parseMountainsCategoryView, parseMountainsFilters } from '@/lib/mountains-filter-query';
import { loadChallenges } from '@/lib/challenges';

export const metadata = { title: 'Mountains', alternates: { canonical: '/peaks' } };

export const dynamic = 'force-dynamic';

export default async function MountainsPage({
  searchParams,
}: {
  searchParams: Promise<{ view?: string | string[]; state?: string | string[]; list?: string | string[]; type?: string | string[] }>;
}) {
  const raw = await searchParams;
  const view = parseMountainsCategoryView(raw.view);
  const { state, list, type } = parseMountainsFilters(raw);

  const viewer = await getViewer();
  const ready = isDatabaseConfigured();
  let error: string | null = ready ? null : 'Postgres is not connected, so peak counts stay at zero.';
  const mine = new Map<string, number>();
  const hikedBy = new Map<string, number>();

  if (ready) {
    try {
      const [counts, memberPeaks] = await Promise.all([
        peakHikerCounts(),
        viewer ? listMemberPeakRows(viewer.id) : Promise.resolve([]),
      ]);
      for (const [slug, n] of counts) hikedBy.set(slug, n);
      for (const row of memberPeaks) mine.set(row.peakSlug, row.count);
    } catch (err) {
      error = loadFailed('mountains list', err, 'The peak counts did not load. Try again in a minute.');
    }
  }

  let rows: MountainTableRow[] = [];
  try {
    rows = await mountainTableRows(hikedBy, mine);
  } catch (err) {
    if (!error) {
      error = loadFailed('mountains list', err, 'The mountain list did not load. Try again in a minute.');
    }
    rows = [];
  }

  const stationsPanel =
    view === 'stations' ? (
      <Suspense fallback={<DirectoryAsyncFallback label="Stations" />}>
        <WeatherStationsPanel />
      </Suspense>
    ) : null;

  const camerasPanel = view === 'cameras' ? <CameraStationsPanel /> : null;
  const challenges = await loadChallenges();
  const listOptions = [{ id: 'all', label: 'All lists' }, ...challenges.map((c) => ({ id: c.id, label: c.short }))];
  const peaksByList = Object.fromEntries(challenges.map((c) => [c.id, c.peaks.map((p) => p.slug)]));

  return (
    <PageWrapper>
      {error ? <Notice tone="error">{error}</Notice> : null}
      <MountainsBrowseShell
        view={view}
        state={state}
        list={list}
        initialType={type}
        rows={rows}
        canMark={Boolean(!error && viewerCanContribute(viewer))}
        signedIn={Boolean(viewer)}
        listOptions={listOptions}
        peaksByList={peaksByList}
        stationsPanel={stationsPanel}
        camerasPanel={camerasPanel}
      />
    </PageWrapper>
  );
}