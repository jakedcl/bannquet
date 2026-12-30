import PageWrapper from '@/components/ui/PageWrapper';
import { RoutesTable } from '@/components/routes/RoutesTable';
import { Card } from '@/components/hub/Card';
import { Notice } from '@/components/hub/Notice';
import { HubPage } from '@/components/hub/Page';
import { CommunityIndexSwitcher } from '@/components/community/CommunityIndexSwitcher';
import { isDatabaseConfigured } from '@/db';
import { listCommunityRoutes } from '@/lib/community-lists';
import { loadFailed } from '@/lib/load-error';

export const metadata = { title: 'Routes' };

export const dynamic = 'force-dynamic';

export default async function RoutesPage() {
  const ready = isDatabaseConfigured();
  let error: string | null = ready ? null : 'The site database is not reachable, so routes cannot be listed.';
  let rows: Awaited<ReturnType<typeof listCommunityRoutes>> = [];

  if (ready) {
    try {
      rows = await listCommunityRoutes();
    } catch (err) {
      error = loadFailed('routes list', err, 'The route list did not load. Try again in a minute.');
    }
  }

  return (
    <PageWrapper>
      <HubPage
        title="Routes"
        width="5xl"
        trailing={<CommunityIndexSwitcher index="routes" className="w-full sm:w-auto" />}
      >
        {error ? <Notice tone="error">{error}</Notice> : null}
        <Card>
          {error ? null : rows.length === 0 ? (
            <p className="text-sm">No routes yet.</p>
          ) : (
            <RoutesTable rows={rows} />
          )}
        </Card>
      </HubPage>
    </PageWrapper>
  );
}