import { Suspense } from 'react';
import PageWrapper from '@/components/ui/PageWrapper';
import { HubPage } from '@/components/hub/Page';
import { DirectoryAsyncFallback } from '@/components/hub/DirectoryAsync';
import { SnowTabPanel } from '@/components/conditions/tabs/SnowTabPanel';
import { SNOW_AVALANCHE_LABEL } from '@/lib/sections';

export const metadata = { title: SNOW_AVALANCHE_LABEL };

export const dynamic = 'force-dynamic';

/** Snow maps and guidance (not on the home hub tab bar; linked from winter note and mountain pages). */
export default function WeatherSnowPage() {
  return (
    <PageWrapper>
      <HubPage title={SNOW_AVALANCHE_LABEL} subtitle="Regional snow maps, stations, and avalanche center links." width="4xl">
        <Suspense fallback={<DirectoryAsyncFallback label="Snow" />}>
          <SnowTabPanel />
        </Suspense>
      </HubPage>
    </PageWrapper>
  );
}