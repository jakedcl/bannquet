import PageWrapper from '@/components/ui/PageWrapper';
import { PinsTable } from '@/components/pins/PinsTable';
import { Card } from '@/components/hub/Card';
import { Notice } from '@/components/hub/Notice';
import { HubPage } from '@/components/hub/Page';
import { CommunityIndexSwitcher } from '@/components/community/CommunityIndexSwitcher';
import { isDatabaseConfigured } from '@/db';
import { listCommunityPins } from '@/lib/community-lists';
import { loadFailed } from '@/lib/load-error';

export const metadata = { title: 'Pins' };

export const dynamic = 'force-dynamic';

export default async function PinsPage() {
  const ready = isDatabaseConfigured();
  let error: string | null = ready ? null : 'The site database is not reachable, so pins cannot be listed.';
  let rows: Awaited<ReturnType<typeof listCommunityPins>> = [];

  if (ready) {
    try {
      rows = await listCommunityPins();
    } catch (err) {
      error = loadFailed('pins list', err, 'The pin list did not load. Try again in a minute.');
    }
  }

  return (
    <PageWrapper>
      <HubPage
        title="Pins"
        width="5xl"
        trailing={<CommunityIndexSwitcher index="pins" className="w-full sm:w-auto" />}
      >
        {error ? <Notice tone="error">{error}</Notice> : null}
        <Card>
          {error ? null : rows.length === 0 ? (
            <p className="text-sm">No pins yet.</p>
          ) : (
            <PinsTable rows={rows} />
          )}
        </Card>
      </HubPage>
    </PageWrapper>
  );
}