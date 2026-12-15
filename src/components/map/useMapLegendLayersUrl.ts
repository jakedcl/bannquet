'use client';

import { useEffect, useMemo } from 'react';
import type { MapTypeId } from '@/lib/maps/map-types';
import { legendValidIdsForMap, replaceMapLayersInLocation } from '@/lib/maps/map-layers-url';

/** Keep `?layers=` in sync with legend toggles without reloading the map or changing the view. */
export function useSyncMapLayersUrl({
  mapId,
  dynamicValidIds,
  enabledIds,
  ready,
}: {
  mapId: MapTypeId;
  dynamicValidIds?: readonly string[];
  enabledIds: ReadonlySet<string>;
  ready: boolean;
}): void {
  const validIds = useMemo(
    () => legendValidIdsForMap(mapId, dynamicValidIds),
    [mapId, dynamicValidIds],
  );

  useEffect(() => {
    if (!ready) return;
    replaceMapLayersInLocation(enabledIds, validIds);
  }, [enabledIds, ready, validIds]);
}