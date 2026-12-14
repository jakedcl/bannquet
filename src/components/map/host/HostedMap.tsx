'use client';

import { useEffect, useRef } from 'react';
import { useMapHost } from './MapHostProvider';

/** The slot a map screen puts in `MapOverlayLayout`'s `map` position: it shows the host's one map. */
export function HostedMap() {
  const host = useMapHost();
  const { mountCanvas, failed } = host;
  const slot = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const parent = slot.current;
    if (!parent) return;
    return mountCanvas(parent);
  }, [mountCanvas]);

  if (failed) {
    return (
      <div className="flex h-full flex-col items-center justify-center p-6 text-center">
        <p className="text-meta font-bold text-ink">Map unavailable</p>
        <p className="mt-2 max-w-md text-meta text-ink-2">
          This browser cannot use WebGL2, so the interactive map did not start. Try another browser or turn on
          hardware acceleration.
        </p>
      </div>
    );
  }
  return <div ref={slot} className="h-full w-full" />;
}
