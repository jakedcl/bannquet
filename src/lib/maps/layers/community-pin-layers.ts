import type { Map as MlMap, GeoJSONSource } from 'maplibre-gl';
import { communityPinClusterGeoJson } from '@/lib/maps/objects/community';
import { mapPinCircleLayout, mapPinCirclePaint, mapPinHitCirclePaint } from '@/lib/maps/map-pin-style';
import type { MapItem } from '@/lib/maps/map-explore';

export const COMMUNITY_PINS = 'explore-pins';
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
    paint: mapPinHitCirclePaint(5),
  });
  map.addLayer({
    id: PIN_DOT,
    type: 'circle',
    source: COMMUNITY_PINS,
    layout,
    paint: mapPinCirclePaint({
      color: ['coalesce', ['get', 'color'], '#1a1a1a'],
      sizeAtFullZoom: 5,
      active: PIN_ACTIVE,
    }),
  });
}

export function syncCommunityPinGeoJson(map: MlMap, items: MapItem[]): void {
  (map.getSource(COMMUNITY_PINS) as GeoJSONSource | undefined)?.setData(communityPinGeoJson(items));
}