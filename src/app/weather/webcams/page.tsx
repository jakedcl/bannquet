import { Suspense } from 'react';
import { ConditionsCategorySwitcher } from '@/components/conditions/ConditionsCategorySwitcher';
import { DirectoryAsyncFallback } from '@/components/hub/DirectoryAsync';
import { HubPage } from '@/components/hub/Page';
import PageWrapper from '@/components/ui/PageWrapper';
import { CameraStationsPanel } from '@/components/weather/stations/CameraStationsPanel';
import { StationsMapPanel } from '@/components/weather/stations/StationsMapPanel';

export const metadata = { title: 'Webcams' };

export const dynamic = 'force-dynamic';

type WebcamsDisplay = 'list' | 'cards' | 'map';

function parseWebcamsDisplay(raw?: string | string[]): WebcamsDisplay {
  const value = Array.isArray(raw) ? raw[0] : raw;
  if (value === 'cards' || value === 'map') return value;
  return 'list';
}

export default async function WebcamsPage({
  searchParams,
}: {
  searchParams: Promise<{ display?: string | string[] }>;
}) {
  const query = await searchParams;
  const display = parseWebcamsDisplay(query.display);

  return (
    <PageWrapper>
      <HubPage
        title="Webcams"
        width="4xl"
        heroLayout="split"
        trailing={(
          <ConditionsCategorySwitcher
            label="Webcams"
            value={display}
            className="w-full min-w-0 max-w-full sm:w-auto"
            items={[
              { id: 'list', label: 'List', href: '/weather/webcams', icon: 'list' },
              { id: 'cards', label: 'Cards', href: '/weather/webcams?display=cards', icon: 'grid' },
              { id: 'map', label: 'Map', href: '/weather/webcams?display=map', icon: 'map' },
            ]}
          />
        )}
      >
        {display === 'map' ? (
          <Suspense fallback={<DirectoryAsyncFallback label="Webcams map" />}>
            <StationsMapPanel view="cameras" />
          </Suspense>
        ) : (
          <Suspense fallback={<DirectoryAsyncFallback label="Webcams" />}>
            <CameraStationsPanel display={display} />
          </Suspense>
        )}
      </HubPage>
    </PageWrapper>
  );
}
