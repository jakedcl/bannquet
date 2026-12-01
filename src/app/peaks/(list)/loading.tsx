import PageWrapper from '@/components/ui/PageWrapper';
import { Card } from '@/components/hub/Card';
import { HubPage } from '@/components/hub/Page';

export default function PeaksLoading() {
  return (
    <PageWrapper>
      <HubPage title="Peak Bag" width="5xl">
        <Card>
          <p className="text-sm">Loading peak bag.</p>
        </Card>
      </HubPage>
    </PageWrapper>
  );
}
