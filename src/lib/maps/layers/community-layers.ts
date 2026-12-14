import type { Map as MlMap } from 'maplibre-gl';
import {
  mapPinDotFill,
  mapPinDotHitRadius,
  mapPinDotRadiusActive,
  mapPinDotStrokeWidth,
} from '@/lib/maps/map-pin-dot';
import {
  exploreRouteCasingWidth,
  exploreRouteHitWidth,
  exploreRouteLineWidth,
} from '@/lib/maps/map-route-line-width';
import type { MapFeatureCollection } from '@/lib/posts';

/** The community map's route lines and clustered pins as MapLibre layers (ids are `explore-*`). */

export const ROUTES = 'explore-routes';
export const PINS = 'explore-pins';
export const PIN_CLUSTERS = 'explore-pin-clusters';
export const PIN_CLUSTER_COUNT = 'explore-pin-cluster-count';
const CLUSTER_MAX_ZOOM = 14;
const CLUSTER_RADIUS = 48;

function addPinLayers(map: MlMap) {
  if (map.getSource(PINS)) return;
  map.addSource(PINS, {
    type: 'geojson',
    data: { type: 'FeatureCollection', features: [] },
    promoteId: 'id',
    cluster: false,
    clusterRadius: CLUSTER_RADIUS,
    clusterMaxZoom: CLUSTER_MAX_ZOOM,
  });
  map.addLayer({
    id: PIN_CLUSTERS,
    type: 'circle',
    source: PINS,
    filter: ['has', 'point_count'],
    paint: {
      'circle-color': '#1a1a1a',
      'circle-radius': ['step', ['get', 'point_count'], 16, 8, 20, 20, 26],
      'circle-stroke-width': 2,
      'circle-stroke-color': '#f4f1ea',
    },
  });
  map.addLayer({
    id: PIN_CLUSTER_COUNT,
    type: 'symbol',
    source: PINS,
    filter: ['has', 'point_count'],
    layout: {
      'text-field': ['get', 'point_count_abbreviated'],
      'text-font': ['Noto Sans Bold'],
      'text-size': 13,
    },
    paint: { 'text-color': '#ffffff' },
  });
  const unclustered = ['!', ['has', 'point_count']] as const;
  map.addLayer({
    id: 'explore-pin-hit',
    type: 'circle',
    source: PINS,
    filter: unclustered as never,
    paint: { 'circle-radius': mapPinDotHitRadius(), 'circle-opacity': 0, 'circle-color': '#000000' },
  });
  map.addLayer({
    id: 'explore-pin-dot',
    type: 'circle',
    source: PINS,
    filter: unclustered as never,
    paint: {
      'circle-color': mapPinDotFill(),
      'circle-radius': mapPinDotRadiusActive(),
      'circle-stroke-width': mapPinDotStrokeWidth(),
      'circle-stroke-color': '#ffffff',
    },
  });
}

export function addCommunityLayers(map: MlMap, lines: MapFeatureCollection) {
  if (!map.getSource(ROUTES)) {
    map.addSource(ROUTES, { type: 'geojson', data: lines, promoteId: 'trackId' });
  }
  const isLine = ['==', ['geometry-type'], 'LineString'] as const;
  // Dashed for routes on foot, solid for wheels and snow.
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

