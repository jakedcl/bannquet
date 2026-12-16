import { encodeMapLayersParam } from '@/lib/maps/map-layers-url';
import { previewContextLayerIds } from '@/lib/maps/map-scene/deep-link';
import type { PagePreviewMapId } from '@/lib/maps/page-preview';
import { unifiedLegendValidIds } from '@/lib/maps/unified-map-legend';

/** Opens the unified map with legend rows that match a browse list (no fly-to). */
export function browseMapHref(mapId: PagePreviewMapId): string {
  const layers = encodeMapLayersParam(previewContextLayerIds(mapId), unifiedLegendValidIds());
  return `/map?layers=${layers}`;
}