import { Suspense } from 'react';
import { ConditionsCategorySwitcher } from '@/components/conditions/ConditionsCategorySwitcher';
import { DirectoryAsyncFallback } from '@/components/hub/DirectoryAsync';
import { CameraStationsPanel } from '@/components/weather/stations/CameraStationsPanel';
import { StationsMapPanel } from '@/components/weather/stations/StationsMapPanel';
import { webcamsHubHref } from '@/lib/conditions/hub-paths';

type WebcamsDisplay = 'list' | 'cards' | 'map';

function parseWebcamsDisplay(raw?: string | string[]): WebcamsDisplay {
  const value = Array.isArray(raw) ? raw[0] : raw;
  if (value === 'cards' || value === 'map') return value;
  return 'list';
}

export function WebcamsTabPanel({ display: displayRaw }: { display?: string | string[] }) {
  const display = parseWebcamsDisplay(displayRaw);

  return (
    <>
      <div className="mb-4 flex justify-end">
        <ConditionsCategorySwitcher
          label="Webcams"
          value={display}
          className="w-full min-w-0 max-w-full sm:w-auto"
          items={[
            { id: 'list', label: 'List', href: webcamsHubHref('list'), icon: 'list' },
            { id: 'cards', label: 'Cards', href: webcamsHubHref('cards'), icon: 'grid' },
            { id: 'map', label: 'Map', href: webcamsHubHref('map'), icon: 'map' },
          ]}
        />
      </div>
      {display === 'map' ? (
        <Suspense fallback={<DirectoryAsyncFallback label="Webcams map" />}>
          <StationsMapPanel view="cameras" />
        </Suspense>
      ) : (
        <Suspense fallback={<DirectoryAsyncFallback label="Webcams" />}>
          <CameraStationsPanel display={display} />
        </Suspense>
      )}
    </>
  );
}