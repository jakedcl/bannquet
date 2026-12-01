'use client';

import type { Map as MlMap } from 'maplibre-gl';
import { createRouteReplay, type RouteReplayHandle } from '@/lib/route-replay/route-replay-map';
import type { ReplayController } from '@/lib/route-replay/replay-controller';

const BROWSE_3D_PITCH = 62;

export type RouteMapReplayBind = {
  map: MlMap | null;
  mapReady: boolean;
  replay: ReplayController;
  routeColor: string;
  threeDRef: { current: boolean };
  enabled: boolean;
};

/** Attaches route replay layers and camera follow to an existing MapLibre map. */
export function bindRouteMapReplay(bind: RouteMapReplayBind): RouteReplayHandle | null {
  const { map, mapReady, replay, routeColor, threeDRef, enabled } = bind;
  if (!map || !mapReady || !enabled) return null;
  return createRouteReplay(map, {
    isThreeD: () => threeDRef.current,
    replay,
    routeColor,
    syncBrowseMode: () => {
      if (threeDRef.current) {
        map.easeTo({ pitch: BROWSE_3D_PITCH, duration: 500 });
        return;
      }
      map.easeTo({ pitch: 0, bearing: 0, duration: 400 });
    },
  });
}