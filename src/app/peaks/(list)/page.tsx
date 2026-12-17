import { Notice } from '@/components/hub/Notice';
import PageWrapper from '@/components/ui/PageWrapper';
import { MountainsBrowseShell } from '@/components/mountains/MountainsBrowseShell';
import { getViewer } from '@/app/sign-in/actions';
import { viewerCanContribute } from '@/lib/membership';
import { listMemberPeakRows, peakHikerCounts } from '@/lib/summits';
import { isDatabaseConfigured } from '@/db';
import { loadFailed } from '@/lib/load-error';
import { mountainTableRows } from '@/lib/mountains-page-rows';
import { mountainsViewParam, parseMountainsFilters } from '@/lib/mountains-filter-query';

export const metadata = { title: 'Mountains', alternates: { canonical: '/peaks' } };

export const dynamic = 'force-dynamic';

export default async function MountainsPage({
  searchParams,
}: {
  searchParams: Promise<{ view?: string | string[]; state?: string | string[]; list?: string | string[] }>;
}) {
  const raw = await searchParams;
  const view = mountainsViewParam(raw.view);
  const { state, list } = parseMountainsFilters(raw);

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

  const rows = mountainTableRows(hikedBy, mine);

  return (
    <PageWrapper>
      {error ? <Notice tone="error">{error}</Notice> : null}
      <MountainsBrowseShell
        view={view}
        state={state}
        list={list}
        rows={rows}
        canMark={Boolean(!error && viewerCanContribute(viewer))}
        signedIn={Boolean(viewer)}
      />
    </PageWrapper>
  );
}