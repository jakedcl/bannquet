'use client';

import { useCallback, useMemo, useState } from 'react';
import type { Map as MlMap } from 'maplibre-gl';
import { mapViewFromSearchParams, type MapView } from '@/lib/maps/map-view';
import type { SnapName } from '@/lib/sheet-snap';
import { useMediaQuery } from '@/lib/use-media-query';
import { useMapOverlayPanels } from './useMapOverlayPanels';

/**
 * The state every map screen keeps for its chrome: phone or desktop, the search sheet's height, which of the
 * Layers and Legend panels are open, the map handle for the zoom buttons, the 3D switch, and whether the map
 * failed to start. A map screen adds only what is its own on top.
 */
export function useMapChrome({
  mapId,
  initialView,
  initialSnap = 'peek',
  legendDefaultOpen,
}: {
  mapId: string;
  initialView?: MapView | null;
  initialSnap?: SnapName;
  legendDefaultOpen?: boolean;
}) {
  const isDesktop = useMediaQuery('(min-width: 768px)', true);
  const [snap, setSnap] = useState<SnapName>(initialSnap);
  const lowerSheet = useCallback(() => setSnap('peek'), []);
  const panels = useMapOverlayPanels({
    mapId,
    phone: !isDesktop,
    sheetSnap: snap,
    onRequestPeek: lowerSheet,
    legendDefaultOpen,
  });
  const [zoomMap, setZoomMap] = useState<MlMap | null>(null);
  const [threeD, setThreeD] = useState(false);
  const [mapFailed, setMapFailed] = useState(false);

  // Prefer the view the server passed from the URL. A one-time window read is
  // stale when this map was prefetched or already mounted without params.
  const mapViewQuery = useMemo(() => {
    if (initialView) return initialView;
    if (typeof window === 'undefined') return null;
    try {
      return mapViewFromSearchParams(new URL(window.location.href).searchParams);
    } catch {
      return null;
    }
  }, [initialView]);

  return { isDesktop, snap, setSnap, ...panels, zoomMap, setZoomMap, threeD, setThreeD, mapFailed, setMapFailed, mapViewQuery };
}
