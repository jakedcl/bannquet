'use client';

import { useMapDetail } from '@/components/map/useMapDetail';
import { useMediaQuery } from '@/lib/use-media-query';
import type { Map as MlMap } from 'maplibre-gl';

/** Detail drawer for embedded browse maps (mountains, places, fishing directories). */
export function useDirectoryMapDetail(map: MlMap | null) {
  const isDesktop = useMediaQuery('(min-width: 768px)', true);
  const detail = useMapDetail({ map, phone: !isDesktop, syncUrl: true, applyPadding: false });
  return { ...detail, phone: !isDesktop };
}