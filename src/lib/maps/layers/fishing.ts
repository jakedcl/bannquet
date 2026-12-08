import {
  type GeoJSONSource,
  type Map as MlMap,
  type MapLayerMouseEvent,
  Popup as MlPopup,
} from 'maplibre-gl';
import type { FishingMapPlace, FreshwaterKind } from '@/lib/fishing/map-places';
import {
  FISHING_GIS_KINDS,
  type FishingGisKind,
  type FishingGisLoadResult,
  type FishingGisProperties,
  type FishingGisSourceId,
} from '@/lib/fishing/fishing-gis-types';
import type { MapLegendGroupId } from '@/lib/maps/objects/types';
import {
  applyFishingLegendVisibility,
  fishingLegendCountsFromGis,
} from './fishing-legend-controls';
import { buildFishingGisPopup, GIS_KIND_LABELS } from './fishing-popup';
import { mergeFishingParkingFeatures } from '@/lib/fishing/fishing-parking-dedupe';
import type { ParkingArea } from '@/lib/fishing/pfr';
import { WATER_PIN_COLOR } from '@/lib/fishing/water-places';
import { syncDepthBasemapLayers } from '@/lib/maps/map-depth';
import { exploreMemberOverlayBeforeId, restackFishingMarkersAboveBasemapDecor } from '@/lib/maps/map-overlay-stack';
import {
  FISHING_FILL_MIN_ZOOM,
  FISHING_GIS_FILL_KINDS,
  FISHING_GIS_LINE_KINDS,
  FISHING_GIS_POINT_KINDS,
  FISHING_KIND_PAINT,
  FISHING_KIND_MIN_ZOOM,
  FISHING_LINE_MIN_ZOOM,
  FISHING_PARKING_LAYER,
  FISHING_PARKING_SOURCE,
  FISHING_POINT_MIN_ZOOM,
  FISHING_LEGEND_ENTRIES,
  KINDS,
  LAKE_COLD_COLOR,
  LAKE_MIXED_COLOR,
  LAKE_WARM_COLOR,
  gisLayerId,
  gisSourceId,
  layerId,
  sourceId,
  FISHING_GIS_CLUSTERS_LAYER,
  FISHING_GIS_POINTS_LAYER,
  type FishingLegendEntry,
} from './fishing-meta';

export { FishingLegend } from './FishingLegend';
export { applyFishingLegendVisibility, fishingLegendCountsFromGis } from './fishing-legend-controls';
export {
  FISHING_FILL_MIN_ZOOM,
  FISHING_INTERACTIVE_LAYER_IDS,
  FISHING_LINE_MIN_ZOOM,
  FISHING_PARKING_LAYER,
  FISHING_PARKING_SOURCE,
  FISHING_PLACE_LAYER_IDS,
  FISHING_POINT_MIN_ZOOM,
  FISHING_LEGEND_ENTRIES,
  type FishingLegendEntry,
} from './fishing-meta';

const EMPTY: GeoJSON.FeatureCollection = { type: 'FeatureCollection', features: [] };

const CLUSTER_RADIUS = 42;
const CLUSTER_MAX_ZOOM = 12;
const FISHING_GIS_POINTS_SOURCE = 'bannquet-fishing-gis-points-src';
const FISHING_GIS_CLUSTER_COUNT = 'bannquet-fishing-gis-cluster-count';
const FISHING_GIS_CLUSTERS = FISHING_GIS_CLUSTERS_LAYER;
const FISHING_GIS_POINTS = FISHING_GIS_POINTS_LAYER;

type HookState = {
  popup: MlPopup;
  river: (event: MapLayerMouseEvent) => void;
  place: (event: MapLayerMouseEvent) => void;
  parking: (event: MapLayerMouseEvent) => void;
  gis: (event: MapLayerMouseEvent) => void;
  cluster: (event: MapLayerMouseEvent) => void;
  abort: AbortController | null;
  timer: ReturnType<typeof setTimeout> | null;
  parkingAreas: ParkingArea[];
  lastGood: Map<FishingGisSourceId, FishingGisLoadResult>;
  onLegendCounts?: (counts: Record<string, number>) => void;
  placeCounts: { river: number; lake: number; stocking: number; parking: number };
};

const hooks = new WeakMap<MlMap, HookState>();

function placePoints(places: FishingMapPlace[], kind: FreshwaterKind) {
  return {
    type: 'FeatureCollection' as const,
    features: places.flatMap((place) => {
      if (place.kind !== kind) return [];
      return [{
        type: 'Feature' as const,
        geometry: { type: 'Point' as const, coordinates: [place.lng, place.lat] },
        properties: {
          id: place.id,
          kind: place.kind,
          name: place.name,
          status: place.status ?? '',
          href:
            place.kind === 'River' && place.site
              ? `/fishing/${place.site}`
              : (place.href ?? ''),
          external: place.external ? 'true' : 'false',
          site: place.site ?? '',
        },
      }];
    }),
  };
}

function line(parent: HTMLElement, text: string, className: string) {
  const node = document.createElement('p');
  node.className = className;
  node.textContent = text;
  parent.append(node);
}

function popupTitle(properties: Record<string, string>): string {
  const raw = (properties.name ?? properties.water ?? '').trim();
  if (raw) return raw;
  const kind = properties.kind ? (GIS_KIND_LABELS[properties.kind as FishingGisKind] ?? properties.kind) : 'Site';
  return kind;
}

function parkingPopup(properties: Record<string, string>): HTMLElement {
  const root = document.createElement('div');
  root.className = 'space-y-1 text-sm';
  line(root, popupTitle(properties), 'pr-6 font-bold');
  const place = [properties.town, properties.county].filter(Boolean).join(', ');
  if (place) line(root, place, 'text-ink-2');
  if (properties.road) line(root, properties.road, 'text-ink-2');
  if (properties.parkingNumber) line(root, `Parking ${properties.parkingNumber}`, 'text-ink-2');
  if (properties.stocked) line(root, `Stocked: ${properties.stocked}`, '');
  if (properties.troutPresent) line(root, `Trout present: ${properties.troutPresent}`, '');
  for (const [href, label] of [
    [properties.mapHref, 'PDF map'],
    [properties.rulesHref, 'Special regulations'],
    [properties.href, properties.source === 'ny-dec' ? 'NYSDEC' : 'Open data listing'],
  ] as const) {
    if (!href) continue;
    const link = document.createElement('a');
    link.href = href;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.className = 'block font-bold underline';
    link.textContent = label;
    root.append(link);
  }
  return root;
}

function placePopup(properties: Record<string, string>): HTMLElement {
  const root = document.createElement('div');
  root.className = 'space-y-1 text-sm';
  line(root, properties.name || 'Water', 'pr-6 font-bold');
  if (properties.kind) line(root, properties.kind, 'text-ink-2');
  if (properties.status) line(root, properties.status, '');
  if (properties.kind === 'River' && properties.site) {
    line(root, 'USGS flow when current; verdict compares to typical for this date.', 'text-caption text-ink-2');
  }
  if (properties.href) {
    const link = document.createElement('a');
    link.href = properties.href;
    if (properties.external === 'true') {
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
    }
    link.className = 'block font-bold underline';
    link.textContent = properties.external === 'true' ? 'Site' : 'Page';
    root.append(link);
  }
  return root;
}

function overlayBeforeId(map: MlMap): string | undefined {
  return exploreMemberOverlayBeforeId(map);
}

function byKind(features: GeoJSON.Feature<GeoJSON.Geometry, FishingGisProperties>[]) {
  const buckets = Object.fromEntries(FISHING_GIS_KINDS.map((k) => [k, [] as GeoJSON.Feature[]])) as Record<
    FishingGisKind,
    GeoJSON.Feature[]
  >;
  for (const feature of features) {
    const kind = feature.properties?.kind;
    if (kind && kind in buckets) buckets[kind].push(feature);
  }
  return buckets;
}

function ensureGisLayers(map: MlMap): void {
  const before = overlayBeforeId(map);

  for (const kind of FISHING_GIS_LINE_KINDS) {
    const id = gisLayerId(kind);
    const src = gisSourceId(kind);
    const paint = FISHING_KIND_PAINT[kind];
    const dash = kind === 'special_regulation' || kind === 'restricted_stream' ? [2, 1] : undefined;
    if (!map.getSource(src)) map.addSource(src, { type: 'geojson', data: EMPTY });
    if (!map.getLayer(id)) {
      map.addLayer({
        id,
        type: 'line',
        source: src,
        minzoom: FISHING_KIND_MIN_ZOOM[kind] ?? FISHING_LINE_MIN_ZOOM,
        layout: { 'line-join': 'round', 'line-cap': 'round' },
        paint: {
          'line-color': paint.color,
          // "Wild trout reproduce" is a thin background line under the named trout waters.
          'line-width': kind === 'trout_reproduction'
            ? ['interpolate', ['linear'], ['zoom'], 11, 0.6, 14, 1.6]
            : ['interpolate', ['linear'], ['zoom'], 10, 1, 14, 2.5],
          'line-opacity': kind === 'trout_reproduction' ? 0.7 : 0.9,
          ...(dash ? { 'line-dasharray': dash } : {}),
        },
      }, before);
    }
  }

  for (const kind of FISHING_GIS_FILL_KINDS) {
    const id = kind === 'fish_consumption_advisory' ? `${gisLayerId(kind)}-fill` : gisLayerId(kind);
    const src = gisSourceId(kind);
    const paint = FISHING_KIND_PAINT[kind];
  if (!map.getSource(src)) map.addSource(src, { type: 'geojson', data: EMPTY });
    if (!map.getLayer(id)) {
      map.addLayer({
        id,
        type: 'fill',
        source: src,
        minzoom: FISHING_FILL_MIN_ZOOM,
        paint: {
          'fill-color': kind === 'lake_guide'
            ? ['match', ['get', 'lakeClass'], 'cold', LAKE_COLD_COLOR, 'warm', LAKE_WARM_COLOR, LAKE_MIXED_COLOR]
            : paint.color,
          // Lake guide is a quiet background tint, lighter than the other fills.
          'fill-opacity': kind === 'lake_guide'
            ? ['interpolate', ['linear'], ['zoom'], 9, 0.1, 12, 0.18]
            : kind === 'fish_consumption_advisory'
              ? ['interpolate', ['linear'], ['zoom'], 9, 0.12, 12, 0.22]
              : ['interpolate', ['linear'], ['zoom'], 9, 0.16, 12, 0.28],
          'fill-outline-color': kind === 'fish_consumption_advisory' ? paint.color : 'rgba(90, 61, 46, 0.4)',
        },
      }, before);
    }
  }

  if (!map.getSource(FISHING_GIS_POINTS_SOURCE)) {
    map.addSource(FISHING_GIS_POINTS_SOURCE, {
      type: 'geojson',
      data: EMPTY,
      cluster: true,
      clusterRadius: CLUSTER_RADIUS,
      clusterMaxZoom: CLUSTER_MAX_ZOOM,
    });
  }
  if (!map.getLayer(FISHING_GIS_CLUSTERS)) {
    map.addLayer({
      id: FISHING_GIS_CLUSTERS,
      type: 'circle',
      source: FISHING_GIS_POINTS_SOURCE,
      filter: ['has', 'point_count'],
      paint: {
        'circle-color': '#1a1a1a',
        'circle-opacity': 0.85,
        'circle-radius': ['step', ['get', 'point_count'], 14, 25, 18, 75, 22],
        'circle-stroke-width': 2,
        'circle-stroke-color': '#f4ede2',
      },
    }, before);
    map.addLayer({
      id: FISHING_GIS_CLUSTER_COUNT,
      type: 'symbol',
      source: FISHING_GIS_POINTS_SOURCE,
      filter: ['has', 'point_count'],
      layout: {
        'text-field': ['get', 'point_count_abbreviated'],
        'text-size': 11,
      },
      paint: { 'text-color': '#f4ede2' },
    }, before);
  }
  if (!map.getLayer(FISHING_GIS_POINTS)) {
    const colorExpr: unknown[] = ['match', ['get', 'kind']];
    const radiusExpr: unknown[] = ['match', ['get', 'kind']];
    for (const kind of FISHING_GIS_POINT_KINDS) {
      const paint = FISHING_KIND_PAINT[kind];
      colorExpr.push(kind, paint.ring ? '#ffffff' : paint.color);
      radiusExpr.push(kind, paint.radius ?? 4.5);
    }
    colorExpr.push(FISHING_KIND_PAINT.boat_launch.color);
    radiusExpr.push(4.5);
    map.addLayer({
      id: FISHING_GIS_POINTS,
      type: 'circle',
      source: FISHING_GIS_POINTS_SOURCE,
      minzoom: FISHING_POINT_MIN_ZOOM,
      filter: ['!', ['has', 'point_count']],
      paint: {
        'circle-color': colorExpr as never,
        'circle-radius': radiusExpr as never,
        'circle-stroke-width': [
          'case',
          ['==', ['get', 'kind'], 'stocking_planned'],
          2.5,
          1,
        ],
        'circle-stroke-color': [
          'match',
          ['get', 'kind'],
          'stocking_planned', FISHING_KIND_PAINT.stocking_planned.color,
          'fish_consumption_advisory', FISHING_KIND_PAINT.fish_consumption_advisory.color,
          '#1a1a1a',
        ],
      },
    }, before);
  }
  for (const kind of FISHING_GIS_POINT_KINDS) {
    const src = gisSourceId(kind);
    if (!map.getSource(src)) map.addSource(src, { type: 'geojson', data: EMPTY });
  }
  restackFishingMarkersAboveBasemapDecor(map);
}

function applyGisData(map: MlMap, body: FishingGisLoadResult, state: HookState): void {
  const buckets = byKind(body.features);
  for (const kind of FISHING_GIS_KINDS) {
    if (kind === 'dec_parking') continue;
    if (FISHING_GIS_POINT_KINDS.includes(kind)) continue;
    const src = gisSourceId(kind);
    (map.getSource(src) as GeoJSONSource | undefined)?.setData({
      type: 'FeatureCollection',
      features: buckets[kind],
    });
  }

  const gisPoints = FISHING_GIS_POINT_KINDS.flatMap((kind) => buckets[kind] as GeoJSON.Feature[]);
  (map.getSource(FISHING_GIS_POINTS_SOURCE) as GeoJSONSource | undefined)?.setData({
    type: 'FeatureCollection',
    features: gisPoints,
  });

  const parkingMerged = mergeFishingParkingFeatures(
    state.parkingAreas,
    buckets.dec_parking as GeoJSON.Feature<GeoJSON.Geometry, FishingGisProperties>[],
  );
  (map.getSource(FISHING_PARKING_SOURCE) as GeoJSONSource | undefined)?.setData({
    type: 'FeatureCollection',
    features: parkingMerged,
  });
  state.placeCounts.parking = parkingMerged.length;
  state.onLegendCounts?.(fishingLegendCountsFromGis(body.counts ?? {}, state.placeCounts));
}

function gisLayerIdForStyle(kind: FishingGisKind, geometry: 'fill' | 'point' | 'line'): string {
  if (kind === 'fish_consumption_advisory' && geometry === 'fill') {
    return `${gisLayerId(kind)}-fill`;
  }
  return gisLayerId(kind);
}

function gisClickLayerIds(): string[] {
  return [
    ...FISHING_GIS_LINE_KINDS.map(gisLayerId),
    ...FISHING_GIS_FILL_KINDS.map((kind) => gisLayerIdForStyle(kind, 'fill')),
    FISHING_GIS_POINTS,
    FISHING_GIS_CLUSTERS,
  ];
}

async function fetchGisViewport(map: MlMap, origin: string): Promise<void> {
  const state = hooks.get(map);
  if (!state) return;
  const bounds = map.getBounds();
  const bbox = `${bounds.getWest()},${bounds.getSouth()},${bounds.getEast()},${bounds.getNorth()}`;
  state.abort?.abort();
  const abort = new AbortController();
  state.abort = abort;

  try {
    const url = new URL(`${origin}/api/fishing/viewport`);
    url.searchParams.set('bbox', bbox);
    url.searchParams.set('zoom', String(Math.round(map.getZoom())));
    const response = await fetch(url, { signal: abort.signal });
    if (!response.ok) throw new Error(`fishing viewport: ${response.status}`);
    const merged = (await response.json()) as FishingGisLoadResult;
    if (abort.signal.aborted) return;
    state.lastGood.clear();
    applyGisData(map, merged, state);
  } catch {
    /* aborted */
  }
}

function scheduleGisFetch(map: MlMap, origin: string): void {
  const state = hooks.get(map);
  if (!state) return;
  if (state.timer) clearTimeout(state.timer);
  state.timer = setTimeout(() => {
    state.timer = null;
    void fetchGisViewport(map, origin);
  }, 350);
}

function detachHooks(map: MlMap): void {
  const state = hooks.get(map);
  if (!state) return;
  map.off('click', layerId('River'), state.river);
  for (const kind of ['Lake', 'Stocking'] as const) {
    map.off('click', layerId(kind), state.place);
  }
  map.off('click', FISHING_PARKING_LAYER, state.parking);
  map.off('click', FISHING_GIS_CLUSTERS, state.cluster);
  for (const id of gisClickLayerIds()) {
    map.off('click', id, state.gis);
  }
  if (state.timer) clearTimeout(state.timer);
  state.abort?.abort();
  state.popup.remove();
  hooks.delete(map);
}

function removeGisLayers(map: MlMap): void {
  for (const lid of [FISHING_GIS_CLUSTER_COUNT, FISHING_GIS_CLUSTERS, FISHING_GIS_POINTS]) {
    if (map.getLayer(lid)) map.removeLayer(lid);
  }
  if (map.getSource(FISHING_GIS_POINTS_SOURCE)) map.removeSource(FISHING_GIS_POINTS_SOURCE);
  for (const kind of FISHING_GIS_KINDS) {
    const id = gisLayerId(kind);
    const src = gisSourceId(kind);
    if (map.getLayer(id)) map.removeLayer(id);
    if (kind === 'fish_consumption_advisory' && map.getLayer(`${id}-fill`)) map.removeLayer(`${id}-fill`);
    if (map.getSource(src)) map.removeSource(src);
  }
}

function removePlaceLayers(map: MlMap): void {
  detachHooks(map);
  for (const kind of KINDS) {
    const id = layerId(kind.id);
    if (map.getLayer(id)) map.removeLayer(id);
    const src = sourceId(kind.id);
    if (map.getSource(src)) map.removeSource(src);
  }
  if (map.getLayer(FISHING_PARKING_LAYER)) map.removeLayer(FISHING_PARKING_LAYER);
  if (map.getSource(FISHING_PARKING_SOURCE)) map.removeSource(FISHING_PARKING_SOURCE);
  removeGisLayers(map);
}

export function removeFishingMapLayer(map: MlMap): void {
  syncDepthBasemapLayers(map, false, '');
  removePlaceLayers(map);
}

type MapWithFish = MlMap & { __fishMove?: () => void; __fishOrigin?: string };

export function addFishingMapLayer(
  map: MlMap,
  options: {
    origin: string
    places: FishingMapPlace[]
    parking?: ParkingArea[]
    onRiverSite?: (site: string) => void
    onLegendCounts?: (counts: Record<string, number>) => void
    legendEnabled?: ReadonlySet<MapLegendGroupId>
  },
): void {
  const before = overlayBeforeId(map);
  syncDepthBasemapLayers(map, true, options.origin);
  ensureGisLayers(map);

  for (const layer of KINDS) {
    const src = sourceId(layer.id);
    const id = layerId(layer.id);
    const data = placePoints(options.places, layer.id);
    if (!map.getSource(src)) map.addSource(src, { type: 'geojson', data });
    else (map.getSource(src) as GeoJSONSource).setData(data);
    if (!map.getLayer(id)) {
      map.addLayer({
        id,
        type: 'circle',
        source: src,
        paint: {
          'circle-radius': layer.radius,
          'circle-color': WATER_PIN_COLOR[layer.id],
          'circle-stroke-width': 1,
          'circle-stroke-color': '#1a1a1a',
        },
      }, before);
    } else {
      map.moveLayer(id, before);
    }
  }

  if (!map.getSource(FISHING_PARKING_SOURCE)) map.addSource(FISHING_PARKING_SOURCE, { type: 'geojson', data: EMPTY });
  if (!map.getLayer(FISHING_PARKING_LAYER)) {
    map.addLayer({
      id: FISHING_PARKING_LAYER,
      type: 'circle',
      source: FISHING_PARKING_SOURCE,
      minzoom: FISHING_POINT_MIN_ZOOM,
      paint: {
        'circle-radius': 4,
        'circle-color': WATER_PIN_COLOR.parking,
        'circle-stroke-width': 1,
        'circle-stroke-color': '#1a1a1a',
      },
    }, before);
  }

  restackFishingMarkersAboveBasemapDecor(map);

  detachHooks(map);
  const popup = new MlPopup({ closeButton: true, maxWidth: '18rem', className: 'bnqt-popup', offset: 8 });
  const river = (event: MapLayerMouseEvent) => {
    const properties = event.features?.[0]?.properties;
    if (!properties) return;
    const site = properties.site;
    if (typeof site === 'string' && site && options.onRiverSite) {
      options.onRiverSite(site);
      return;
    }
    popup.remove();
    popup.setLngLat(event.lngLat).setDOMContent(placePopup(properties as Record<string, string>)).addTo(map);
  };
  const place = (event: MapLayerMouseEvent) => {
    const properties = event.features?.[0]?.properties;
    if (!properties) return;
    popup.remove();
    popup.setLngLat(event.lngLat).setDOMContent(placePopup(properties as Record<string, string>)).addTo(map);
  };
  const onParking = (event: MapLayerMouseEvent) => {
    const properties = event.features?.[0]?.properties;
    if (!properties) return;
    popup.remove();
    popup.setLngLat(event.lngLat).setDOMContent(parkingPopup(properties as Record<string, string>)).addTo(map);
  };
  const onGis = (event: MapLayerMouseEvent) => {
    const properties = event.features?.[0]?.properties;
    if (!properties?.kind) return;
    popup.remove();
    const featureId = event.features?.[0]?.id != null ? String(event.features[0].id) : undefined;
    popup
      .setLngLat(event.lngLat)
      .setDOMContent(buildFishingGisPopup(properties as Record<string, string>, featureId))
      .addTo(map);
  };
  const onCluster = (event: MapLayerMouseEvent) => {
    const feature = event.features?.[0];
    const clusterId = feature?.properties?.cluster_id;
    const source = map.getSource(FISHING_GIS_POINTS_SOURCE) as GeoJSONSource | undefined;
    if (!source || clusterId == null || !feature?.geometry || feature.geometry.type !== 'Point') return;
    const coordinates = (feature.geometry as GeoJSON.Point).coordinates as [number, number];
    void source.getClusterExpansionZoom(Number(clusterId)).then((zoom) => {
      map.easeTo({ center: coordinates, zoom });
    });
  };

  const pointerOn = () => { map.getCanvas().style.cursor = 'pointer'; };
  const pointerOff = () => { map.getCanvas().style.cursor = ''; };

  map.on('click', layerId('River'), river);
  for (const kind of ['Lake', 'Stocking'] as const) {
    map.on('click', layerId(kind), place);
    map.on('mouseenter', layerId(kind), pointerOn);
    map.on('mouseleave', layerId(kind), pointerOff);
  }
  map.on('mouseenter', layerId('River'), pointerOn);
  map.on('mouseleave', layerId('River'), pointerOff);
  map.on('click', FISHING_PARKING_LAYER, onParking);
  map.on('mouseenter', FISHING_PARKING_LAYER, pointerOn);
  map.on('mouseleave', FISHING_PARKING_LAYER, pointerOff);
  map.on('click', FISHING_GIS_CLUSTERS, onCluster);
  map.on('mouseenter', FISHING_GIS_CLUSTERS, pointerOn);
  map.on('mouseleave', FISHING_GIS_CLUSTERS, pointerOff);
  for (const id of gisClickLayerIds()) {
    map.on('click', id, onGis);
    map.on('mouseenter', id, pointerOn);
    map.on('mouseleave', id, pointerOff);
  }

  const placeCounts = {
    river: options.places.filter((row) => row.kind === 'River').length,
    lake: options.places.filter((row) => row.kind === 'Lake').length,
    stocking: options.places.filter((row) => row.kind === 'Stocking').length,
    parking: options.parking?.length ?? 0,
  };
  hooks.set(map, {
    popup,
    river,
    place,
    parking: onParking,
    gis: onGis,
    cluster: onCluster,
    abort: null,
    timer: null,
    parkingAreas: options.parking ?? [],
    lastGood: new Map(),
    onLegendCounts: options.onLegendCounts,
    placeCounts,
  });
  options.onLegendCounts?.(fishingLegendCountsFromGis({}, placeCounts));
  if (options.legendEnabled) applyFishingLegendVisibility(map, options.legendEnabled);
  void fetchGisViewport(map, options.origin);
}

export function syncFishingMapLayer(
  map: MlMap,
  active: boolean,
  options: {
    origin: string
    places: FishingMapPlace[]
    parking?: ParkingArea[]
    onRiverSite?: (site: string) => void
    onLegendCounts?: (counts: Record<string, number>) => void
    legendEnabled?: ReadonlySet<MapLegendGroupId>
  },
): void {
  const m = map as MapWithFish;
  if (!active) {
    if (m.__fishMove) {
      map.off('moveend', m.__fishMove);
      m.__fishMove = undefined;
      m.__fishOrigin = undefined;
    }
    removeFishingMapLayer(map);
    return;
  }

  if (!hooks.get(map)) {
    addFishingMapLayer(map, options);
  } else {
    const state = hooks.get(map)!;
    state.parkingAreas = options.parking ?? [];
    state.onLegendCounts = options.onLegendCounts;
    state.placeCounts = {
      river: options.places.filter((row) => row.kind === 'River').length,
      lake: options.places.filter((row) => row.kind === 'Lake').length,
      stocking: options.places.filter((row) => row.kind === 'Stocking').length,
      parking: options.parking?.length ?? 0,
    };
    options.onLegendCounts?.(fishingLegendCountsFromGis({}, state.placeCounts));
    if (options.legendEnabled) applyFishingLegendVisibility(map, options.legendEnabled);
  }

  if (!m.__fishMove) {
    m.__fishOrigin = options.origin;
    m.__fishMove = () => {
      if (m.__fishOrigin) scheduleGisFetch(map, m.__fishOrigin);
    };
    map.on('moveend', m.__fishMove);
  } else {
    m.__fishOrigin = options.origin;
  }
}