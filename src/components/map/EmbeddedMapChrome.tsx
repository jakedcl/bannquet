'use client';

import { useState, type ReactNode } from 'react';
import {
  UnifiedMapSidebarCollapseButton,
  UnifiedMapSidebarDetail,
} from '@/components/map/host/UnifiedMapSidebar';
import type { MapDetailPayload } from '@/lib/maps/map-detail-types';
import { useMediaQuery } from '@/lib/use-media-query';

/**
 * Docked sidebar + bottom panel chrome for embedded directory maps (matches `/map` host layout).
 */
export function EmbeddedMapChrome({
  map,
  browse,
  detailOpen,
  payloads,
  onDetailBack,
  className = 'h-[min(60vh,28rem)] w-full border border-hairline',
}: {
  map: ReactNode;
  browse: ReactNode;
  detailOpen: boolean;
  payloads: readonly MapDetailPayload[];
  onDetailBack: () => void;
  className?: string;
}) {
  const isDesktop = useMediaQuery('(min-width: 768px)', true);
  const phone = !isDesktop;
  const [sidebarOpen, setSidebarOpen] = useState(true);

  const sidebarBody = detailOpen ? (
    <UnifiedMapSidebarDetail payloads={payloads} onBack={onDetailBack} backLabel="Back" />
  ) : (
    browse
  );

  if (phone) {
    return (
      <div className={`flex min-h-0 flex-col overflow-hidden bg-surface-gray ${className}`}>
        <div className="relative min-h-0 flex-1">{map}</div>
        <aside
          aria-label="Map details"
          className="flex max-h-[min(48dvh,24rem)] min-h-[8rem] shrink-0 flex-col overflow-hidden border-t border-hairline bg-surface px-2 py-2"
        >
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">{sidebarBody}</div>
        </aside>
      </div>
    );
  }

  return (
    <div className={`flex min-h-0 overflow-hidden bg-surface-gray ${className}`}>
      {sidebarOpen ? (
        <aside
          aria-label="Map details"
          className="map-sidebar flex h-full shrink-0 flex-col overflow-hidden border-r border-hairline bg-surface px-2 py-3"
        >
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">{sidebarBody}</div>
        </aside>
      ) : null}
      <UnifiedMapSidebarCollapseButton
        sidebarOpen={sidebarOpen}
        onToggleSidebar={() => setSidebarOpen((value) => !value)}
      />
      <div className="relative min-h-0 min-w-0 flex-1">{map}</div>
    </div>
  );
}