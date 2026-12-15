import type { Map as MlMap } from 'maplibre-gl';
import { mapPinCircleLayout, mapPinHitCirclePaint } from '@/lib/maps/map-pin-style';
import { mapPinImageId } from '@/lib/maps/map-pin-glyphs';
import { mapPinSymbolLayout, mapPinSymbolPaint } from '@/lib/maps/map-pin-symbol';
import { thumbSrc, type MapItem } from '@/lib/maps/map-explore';

export const COMMUNITY_PHOTOS = 'explore-photos';
export const PHOTO_HIT = 'explore-photo-hit';
export const PHOTO_DOT = 'explore-photo-dot';

/** GPU fallback only (photos without a thumbnail use the shared pin; thumbs are DOM markers). */
export const COMMUNITY_PHOTO_LAYERS = [PHOTO_HIT, PHOTO_DOT] as const;

const PHOTO_ACTIVE = { key: 'active', scale: 1.9 } as const;

export function communityPhotoPinGeoJson(items: MapItem[]): GeoJSON.FeatureCollection {
  return {
    type: 'FeatureCollection',
    features: items
      .filter((item) => item.kind === 'photo' && item.plottable && !thumbSrc(item, 96))
      .map((item) => ({
        type: 'Feature',
        id: item.id,
        geometry: { type: 'Point', coordinates: [item.lng, item.lat] },
        properties: { id: item.id, color: item.color, sortKey: 40 },
      })),
  };
}

export function addCommunityPhotoLayers(map: MlMap): void {
  if (map.getSource(COMMUNITY_PHOTOS)) return;
  map.addSource(COMMUNITY_PHOTOS, {
    type: 'geojson',
    data: { type: 'FeatureCollection', features: [] },
    promoteId: 'id',
  });
  const layout = mapPinCircleLayout('sortKey');
  map.addLayer({
    id: PHOTO_HIT,
    type: 'circle',
    source: COMMUNITY_PHOTOS,
    layout,
    paint: mapPinHitCirclePaint(4.5),
  });
  map.addLayer({
    id: PHOTO_DOT,
    type: 'symbol',
    source: COMMUNITY_PHOTOS,
    layout: mapPinSymbolLayout(mapPinImageId('photo'), 'sortKey', PHOTO_ACTIVE),
    paint: mapPinSymbolPaint({ color: ['coalesce', ['get', 'color'], '#3d4f5f'] }),
  });
}