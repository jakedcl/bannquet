'use client';

import { useEffect, useState } from 'react';
import {
  defaultLegendMoreOpen,
  loadMapLegendMoreOpen,
  saveMapLegendMoreOpen,
} from '@/lib/maps/map-legend-more';

/** Collapsed "More" block shared by map legends; open state is saved per map. */
export function MapLegendMore({
  mapId,
  count,
  children,
}: {
  mapId: string;
  count: number;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(() => loadMapLegendMoreOpen(mapId) ?? defaultLegendMoreOpen());

  useEffect(() => {
    saveMapLegendMoreOpen(mapId, open);
  }, [mapId, open]);

  if (count === 0) return null;

  return (
    <details
      open={open || undefined}
      onToggle={(event) => setOpen(event.currentTarget.open)}
      className="group border-t border-hairline"
    >
      <summary className="flex min-h-8 cursor-pointer list-none items-center gap-2 px-1.5 text-caption text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-light">
        <span className="font-bold uppercase tracking-caps text-ink-2">More</span>
        <span className="ml-auto shrink-0 text-caption font-bold tabular-nums text-ink-3">{count}</span>
        <span aria-hidden className="text-ink-3 transition-transform group-open:rotate-90">
          ›
        </span>
      </summary>
      <div className="flex flex-col pb-1">{children}</div>
    </details>
  );
}