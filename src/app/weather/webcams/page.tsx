import PageWrapper from '@/components/ui/PageWrapper';
import { HubPage } from '@/components/hub/Page';
import { WebcamsList } from '@/components/weather/WebcamsList';

export const metadata = { title: 'Webcams' };

export default function WebcamsPage() {
  return (
    <PageWrapper>
      <HubPage eyebrow="Mountain weather" title="Webcams" width="4xl">
        <WebcamsList />
      </HubPage>
    </PageWrapper>
  );
}