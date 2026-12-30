import type { ReactNode } from 'react';
import { MapHostShell } from '@/components/map/host/MapHostShell';

/**
 * The maps that share one live map. Pages in this group show only their own screen; the map itself, and what
 * every map has in common, lives in the host above them and stays alive while you move between these pages.
 */
export default function MapHostLayout({ children }: { children: ReactNode }) {
  return (
    <div className="full-screen-page map-bleed hub fixed inset-x-0 top-[var(--bar-h)] bottom-0 z-0 overflow-hidden">
      <MapHostShell>{children}</MapHostShell>
    </div>
  );
}
