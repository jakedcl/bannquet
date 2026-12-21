import { Suspense } from 'react';
import { DirectoryAsyncFallback } from '@/components/hub/DirectoryAsync';
import { CameraStationsPanel } from '@/components/weather/stations/CameraStationsPanel';
import { StationsMapPanel } from '@/components/weather/stations/StationsMapPanel';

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