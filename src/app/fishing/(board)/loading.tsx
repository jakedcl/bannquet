import PageWrapper from '@/components/ui/PageWrapper';
import { Card } from '@/components/hub/Card';
import { LoadingLines } from '@/components/ui/LoadingLines';
import { HubPage } from '@/components/hub/Page';

export default function FishingLoading() {
  return (
    <PageWrapper>
      <HubPage title="Fishing" width="6xl">
        <Card>
          <LoadingLines label="Loading fishing." />
        </Card>
      </HubPage>
    </PageWrapper>
  );
}
