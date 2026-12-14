import type { Map as MlMap } from 'maplibre-gl';
import { mapPinCircleLayout } from '@/lib/maps/map-pin-style';
import { mapPinDotCirclePaint, mapPinDotHitPaint } from '@/lib/maps/map-pin-dot';
import {
  exploreRouteCasingWidth,
  exploreRouteHitWidth,
  exploreRouteLineWidth,
} from '@/lib/maps/map-route-line-width';
import { addCommunityPhotoLayers } from '@/lib/maps/layers/community-photo-layers';
import type { MapFeatureCollection } from '@/lib/posts';

/** The community map's route lines and pins as MapLibre layers (ids are `explore-*`). */

export const ROUTES = 'explore-routes';
export const PINS = 'explore-pins';
export const PIN_HIT = 'explore-pin-hit';
export const PIN_DOT = 'explore-pin-dot';

function addPinLayers(map: MlMap) {
  if (map.getSource(PINS)) return;
  map.addSource(PINS, {
    type: 'geojson',
    data: { type: 'FeatureCollection', features: [] },
    promoteId: 'id',
  });
  map.addLayer({
    id: PIN_HIT,
    type: 'circle',
    source: PINS,
    layout: mapPinCircleLayout('sortKey'),
    paint: mapPinDotHitPaint(),
  });
  map.addLayer({
    id: PIN_DOT,
    type: 'circle',
    source: PINS,
    layout: mapPinCircleLayout('sortKey'),
    paint: mapPinDotCirclePaint(true),
  });
  addCommunityPhotoLayers(map);
}

export function addCommunityLayers(map: MlMap, lines: MapFeatureCollection) {
  if (!map.getSource(ROUTES)) {
    map.addSource(ROUTES, { type: 'geojson', data: lines, promoteId: 'trackId' });
  }
  const isLine = ['==', ['geometry-type'], 'LineString'] as const;
  map.addLayer({
    id: 'explore-route-casing',
    type: 'line',
    source: ROUTES,
    filter: isLine as never,
    layout: { 'line-join': 'round', 'line-cap': 'round' },
    paint: {
      'line-color': '#1a1714',
      'line-opacity': 0.92,
      'line-width': exploreRouteCasingWidth(),
    },
  });
  map.addLayer({
    id: 'explore-route-hit',
    type: 'line',
    source: ROUTES,
    filter: isLine as never,
    layout: { 'line-join': 'round', 'line-cap': 'round' },
    paint: { 'line-color': '#000000', 'line-opacity': 0, 'line-width': exploreRouteHitWidth() },
  });
  map.addLayer({
    id: 'explore-route-line',
    type: 'line',
    source: ROUTES,
    filter: isLine as never,
    layout: { 'line-join': 'round', 'line-cap': 'round' },
    paint: {
      'line-color': ['get', 'color'],
      'line-width': exploreRouteLineWidth(),
    },
  });
  addPinLayers(map);
}

export { COMMUNITY_PHOTO_LAYERS } from '@/lib/maps/layers/community-photo-layers';