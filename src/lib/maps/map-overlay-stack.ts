import type { Map as MlMap } from 'maplibre-gl';

type DecorLayerRef = { id: string; type?: string; source?: string };
import { DEPTH_LAYER_IDS } from './map-depth';
import { FISHING_GIS_FILL_KINDS, FISHING_GIS_LINE_KINDS, FISHING_GIS_POINT_KINDS, gisLayerId } from './layers/fishing-meta';

/** Routes, pins, and photos stay above fishing; this is the anchor fishing markers sit under. */
export function exploreMemberOverlayBeforeId(map: MlMap): string | undefined {
  return (
    map.getLayer('host-overlay-top')?.id ??
    map.getLayer('explore-pin-hit')?.id ??
    map.getLayer('explore-pin-dot')?.id ??
    map.getStyle().layers?.find((layer) => layer.id.startsWith('explore-'))?.id
  );
}

export function isFishingMapLayerId(id: string): boolean {
  return id.startsWith('bannquet-fishing-');
}

const HYBRID_DECOR_PREFIXES = ['bannquet-hybrid-osm-', 'bannquet-hybrid-trails', 'bannquet-hybrid-catalog-peaks'];
const CONTOUR_DECOR = new Set(['bannquet-contour-lines', 'bannquet-contour-labels']);

function isOpenFreeMapBasemapLayer(layer: DecorLayerRef): boolean {
  if (layer.id.startsWith('bannquet-')) return false;
  const source = typeof layer.source === 'string' ? layer.source : undefined;
  return source === 'openmaptiles' || source === 'ne2_shaded';
}

/** OSM / shoreline decor that must not paint over fishing markers. */
export function isBasemapDecorLayer(layer: DecorLayerRef): boolean {
  const { id, type } = layer;
  if (DEPTH_LAYER_IDS.has(id)) return true;
  if (CONTOUR_DECOR.has(id)) return false;
  if (HYBRID_DECOR_PREFIXES.some((prefix) => id.startsWith(prefix) || id === prefix)) return true;
  if (type === 'background') return false;
  if (isOpenFreeMapBasemapLayer(layer)) {
    if (type === 'fill' && (id === 'water' || id.includes('water') || id.includes('ocean'))) return true;
    if (id.startsWith('waterway') || id.includes('water_name') || id.includes('waterway')) return true;
    if (type === 'symbol' && (id.includes('water') || id.includes('waterway'))) return true;
    if (type === 'line' && id.startsWith('waterway')) return true;
  }
  return false;
}

function fishingLayerRank(id: string): number {
  if (id.includes('tide-station') || id.includes('usgs-flow')) return 90;
  if (
    id.includes('coastal-access')
    || id.includes('fish-consumption-advisory')
    || id.includes('fishing-pier')
    || id.includes('boat-launch')
    || id.includes('fishing-access')
  ) return 85;
  if (id.includes('stocking-planned') || id.includes('stocked-water')) return 80;
  if (id.includes('fishing-river') || id.includes('fishing-lake') || id.includes('fishing-stocking')) return 75;
  if (id.includes('fishing-parking')) return 70;
  for (const kind of FISHING_GIS_POINT_KINDS) {
    if (id === gisLayerId(kind)) return 80;
  }
  for (const kind of FISHING_GIS_LINE_KINDS) {
    if (id === gisLayerId(kind)) return 30;
  }
  for (const kind of FISHING_GIS_FILL_KINDS) {
    if (id === gisLayerId(kind) || id === `${gisLayerId(kind)}-fill`) return 20;
  }
  return 50;
}

/** Sort fishing layers bottom → top (points and tide stations nearest member overlay anchor). */
export function sortFishingLayerIds(ids: readonly string[]): string[] {
  return [...ids].sort((a, b) => fishingLayerRank(a) - fishingLayerRank(b));
}

export function fishingLayerIdsOnMap(map: MlMap): string[] {
  return (map.getStyle().layers ?? []).map((layer) => layer.id).filter(isFishingMapLayerId);
}

/** True when every fishing layer sorts above every decor layer on the map. */
export function fishingMarkersAboveBasemapDecor(layerIds: readonly string[]): boolean {
  const fishing = layerIds.filter(isFishingMapLayerId);
  if (fishing.length === 0) return true;
  const decor = layerIds.filter((id) => isBasemapDecorLayer({ id }));
  if (decor.length === 0) return true;
  const minFishing = Math.min(...fishing.map((id) => layerIds.indexOf(id)));
  const maxDecor = Math.max(...decor.map((id) => layerIds.indexOf(id)));
  return minFishing > maxDecor;
}

/** Push basemap water/shoreline/hybrid/depth decor below the fishing stack; keep routes and pins above fishing. */
export function restackFishingMarkersAboveBasemapDecor(map: MlMap): void {
  const before = exploreMemberOverlayBeforeId(map);
  if (!before) return;

  const fishingIds = fishingLayerIdsOnMap(map);
  if (fishingIds.length === 0) return;

  const styleLayers = map.getStyle().layers ?? [];
  const firstFishing = styleLayers.find((layer) => isFishingMapLayerId(layer.id))?.id;
  if (!firstFishing) return;

  for (const layer of styleLayers) {
    if (!isBasemapDecorLayer(layer)) continue;
    if (!map.getLayer(layer.id)) continue;
    try {
      map.moveLayer(layer.id, firstFishing);
    } catch {
      /* layer removed while re-stacking */
    }
  }

  for (const id of sortFishingLayerIds(fishingIds)) {
    if (!map.getLayer(id)) continue;
    try {
      map.moveLayer(id, before);
    } catch {
      /* layer removed while re-stacking */
    }
  }
}