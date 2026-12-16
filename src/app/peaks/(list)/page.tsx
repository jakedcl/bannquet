import { Notice } from '@/components/hub/Notice';
import PageWrapper from '@/components/ui/PageWrapper';
import { PeaksTable, type PeakTableRow } from '@/components/peaks/PeaksTable';
import { Card } from '@/components/hub/Card';
import { getViewer } from '@/app/sign-in/actions';
import { allPeaks } from '@/lib/challenges';
import { viewerCanContribute } from '@/lib/membership';
import { listMemberPeakRows, peakHikerCounts } from '@/lib/summits';
import { isDatabaseConfigured } from '@/db';
import { loadFailed } from '@/lib/load-error';
import { HubPage } from '@/components/hub/Page';
import { ViewOnMapLink } from '@/components/map/ViewOnMapLink';
import { PeakFinderLink } from '@/components/peaks/PeakFinderLink';

export const metadata = { title: 'Peaks' };

export const dynamic = 'force-dynamic';

const STATES: Record<string, string> = {
  cat3500: 'NY',
  adk46: 'NY',
  nh48: 'NH',
  vt4000: 'VT',
  me4000: 'ME',
};

export default async function PeaksPage() {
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
      error = loadFailed('peaks list', err, 'The peak counts did not load. Try again in a minute.');
    }
  }

  const rows: PeakTableRow[] = allPeaks().map((peak) => ({
    slug: peak.slug,
    name: peak.name,
    elevationFt: peak.elevationFt,
    lat: peak.lat,
    lng: peak.lng,
    state: STATES[peak.listId] ?? '—',
    hikedBy: hikedBy.get(peak.slug) ?? 0,
    mine: mine.get(peak.slug) ?? 0,
  }));

  return (
    <PageWrapper>
      <HubPage title="Peaks" width="5xl" trailing={<ViewOnMapLink mapId="community" />}>
        {error ? <Notice tone="error">{error}</Notice> : null}
        <PeakFinderLink />
        <Card>
          <PeaksTable rows={rows} canMark={Boolean(!error && viewerCanContribute(viewer))} signedIn={Boolean(viewer)} />
        </Card>
      </HubPage>
    </PageWrapper>
  );
}
