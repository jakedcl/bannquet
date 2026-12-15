import type { Map as MlMap, GeoJSONSource } from 'maplibre-gl';
import { communityPinClusterGeoJson } from '@/lib/maps/objects/community';
import { mapPinCircleLayout, mapPinHitCirclePaint } from '@/lib/maps/map-pin-style';
import { COMMUNITY_PIN_KIND_ICON } from '@/lib/maps/map-pin-glyphs';
import { mapPinSymbolLayout, mapPinSymbolPaint } from '@/lib/maps/map-pin-symbol';
import type { MapItem } from '@/lib/maps/map-explore';

export const COMMUNITY_PINS = 'explore-pins';
/** Kept for overlay stack ordering (`explore-pin-dot` was the GPU pin layer id). */
export const PIN_HIT = 'explore-pin-hit';
export const PIN_DOT = 'explore-pin-dot';

export const COMMUNITY_PIN_LAYERS = [PIN_HIT, PIN_DOT] as const;

const PIN_ACTIVE = { key: 'active', scale: 1.45 } as const;

export function communityPinGeoJson(items: MapItem[]): GeoJSON.FeatureCollection {
  return communityPinClusterGeoJson(items);
}

export function addCommunityPinLayers(map: MlMap): void {
  if (map.getSource(COMMUNITY_PINS)) return;
  map.addSource(COMMUNITY_PINS, {
    type: 'geojson',
    data: { type: 'FeatureCollection', features: [] },
    promoteId: 'id',
  });
  const layout = mapPinCircleLayout('sortKey');
  map.addLayer({
    id: PIN_HIT,
    type: 'circle',
    source: COMMUNITY_PINS,
    layout,
    paint: mapPinHitCirclePaint(),
  });
  map.addLayer({
    id: PIN_DOT,
    type: 'symbol',
    source: COMMUNITY_PINS,
    layout: mapPinSymbolLayout(COMMUNITY_PIN_KIND_ICON, 'sortKey', PIN_ACTIVE),
    paint: mapPinSymbolPaint({ color: ['coalesce', ['get', 'color'], '#1a1a1a'] }),
  });
}

export function syncCommunityPinGeoJson(map: MlMap, items: MapItem[]): void {
  (map.getSource(COMMUNITY_PINS) as GeoJSONSource | undefined)?.setData(communityPinGeoJson(items));
}