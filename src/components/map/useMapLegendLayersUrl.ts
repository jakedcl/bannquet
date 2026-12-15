'use client';

import { useEffect, useMemo } from 'react';
import type { MapTypeId } from '@/lib/maps/map-types';
import { legendValidIdsForMap, replaceMapLayersInLocation } from '@/lib/maps/map-layers-url';
import { UNIFIED_MAP_LEGEND_ID } from '@/lib/maps/unified-map-legend';
import { unifiedLegendValidIds } from '@/lib/maps/map-presets';

/** Keep `?layers=` in sync with legend toggles without reloading the map or changing the view. */
export function useSyncMapLayersUrl({
  mapId,
  dynamicValidIds,
  enabledIds,
  ready,
}: {
  mapId: MapTypeId | typeof UNIFIED_MAP_LEGEND_ID;
  dynamicValidIds?: readonly string[];
  enabledIds: ReadonlySet<string>;
  ready: boolean;
}): void {
  const validIds = useMemo(() => {
    if (mapId === UNIFIED_MAP_LEGEND_ID) return unifiedLegendValidIds(dynamicValidIds ?? []);
    return legendValidIdsForMap(mapId, dynamicValidIds);
  }, [mapId, dynamicValidIds]);

  useEffect(() => {
    if (!ready) return;
    replaceMapLayersInLocation(enabledIds, validIds);
  }, [enabledIds, ready, validIds]);
}