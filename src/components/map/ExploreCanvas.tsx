'use client';

import { useEffect, useRef } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import {
  LngLatBounds,
  Map as MlMap,
  Marker,
  Popup,
  setWorkerUrl,
  type GeoJSONSource,
  type StyleSpecification,
} from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import {
  MAP_LOADING_BACKGROUND,
  OPENFREEMAP_STYLE_URL,
  TERRAIN_ATTRIBUTION,
  ESRI_WORLD_IMAGERY_MAX_ZOOM,
  ESRI_WORLD_IMAGERY_TILES,
  mapCreditLine,
  type BasemapId,
} from '@/lib/maps/map';
import { rasterBasemapForLayers, type MapBaseMode } from '@/lib/maps/map-base-mode';
import { scheduleCompactAttributionCollapse } from '@/lib/maps/overlay-layout';
import { fitNortheastHomeView, jumpToMapView } from '@/lib/maps/map-view';
import { ensureContourDem } from '@/lib/maps/map-contour';
import { usgsRasterTransformRequest } from '@/lib/usgs-raster-request';
import type { FishingMapPlace } from '@/lib/fishing/map-places';
import type { MapLegendGroupId } from '@/lib/maps/objects/types';
import type { ParkingArea } from '@/lib/fishing/pfr';
import { FISHING_INTERACTIVE_LAYER_IDS } from '@/lib/maps/layers/fishing-meta';
import { BACKCOUNTRY_INTERACTIVE_LAYER_IDS } from '@/lib/maps/layers/backcountry-meta';
import { syncBackcountryMapLayer } from '@/lib/maps/layers/backcountry';
import { syncFishingMapLayer } from '@/lib/maps/layers/fishing';
import { applyHybridTopoOverlays } from '@/lib/maps/map-hybrid-client';
import {
  applyBasemapOnMap,
  hybridBasemapWithoutLabels,
  styleForBasemap,
  topoRasterOnlyStyle,
  usgsRasterOnlyStyle,
} from '@/lib/maps/map-style';
import { canUseWebGl2 } from '@/lib/maps/map-webgl';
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
import { nearestTrack, type TrackCandidate } from '@/lib/nearest-line';
import {
  findItem,
  itemKey,
  pileAt,
  panLimit,
  pileTolerancePx,
  thumbSrc,
  type ExploreData,
  type ItemKind,
  type MapItem,
  type ScreenItem,
  type Selection,
} from '@/lib/maps/map-explore';
import { communityPinClusterGeoJson } from '@/lib/maps/objects/community';
import type { MapFeatureCollection } from '@/lib/posts';
import { PhotoPopupCard } from './ExplorePanel';

// Turbopack rewrites import.meta.url, so MapLibre looks for its worker next to
// the page chunk and gets HTML back. Serve the real worker as a static file.
setWorkerUrl('/maplibre-gl-worker.mjs');

export type PileMember = { kind: ItemKind; id: string };

type Props = {
  data: ExploreData;
  /** Items the pills let onto the map. */
  items: MapItem[];
  /** Route lines for the routes in `items`. */
  lines: MapFeatureCollection;
  selection: Selection | null;
  /** A marker to lift without selecting it (the card being looked at in the pile strip). */
  highlight: PileMember | null;
  onSelect: (selection: Selection | null) => void;
  onPile: (members: PileMember[]) => void;
  pile: PileMember[] | null;
  basemap: BasemapId;
  /** Satellite / topo / hybrid under fishing & backcountry layer profiles. */
  baseMode?: MapBaseMode;
  initialView?: { lng: number; lat: number; zoom: number } | null;
  fishingPlaces: FishingMapPlace[];
  fishingParking: ParkingArea[];
  threeD: boolean;
  /** The person tilted the map by hand while 3D was off. */
  onThreeDGesture: () => void;
  /** The person dragged the map (not a move the app made). */
  onUserPan: () => void;
  onMapError: () => void;
  /** Current map zoom (for backcountry zoom hints). */
  onMapZoom?: (zoom: number) => void;
  /** How much of the bottom of the map the phone sheet covers, so the selection stays clear of it. */
  bottomInset: number;
  /** A spot along the open route (from dragging along its elevation profile). */
  scrub: { lng: number; lat: number; color: string } | null;
  /** Fires when the MapLibre instance is ready (after the first real style load). */
  onMap?: (map: MlMap | null, ready: boolean) => void;
  /** While route replay is running, skip refitting the camera to the selection. */
  replayActive?: boolean;
  fishingLegendEnabled?: ReadonlySet<MapLegendGroupId>;
  backcountryLegendEnabled?: ReadonlySet<MapLegendGroupId>;
  onFishingLegendCounts?: (counts: Record<string, number>) => void;
  onBackcountryLegendCounts?: (counts: Record<string, number>) => void;
};

function fishingLayerOptions(
  origin: string,
  places: FishingMapPlace[],
  parking: ParkingArea[],
  props: Pick<Props, 'fishingLegendEnabled' | 'onFishingLegendCounts'>,
) {
  return {
    origin,
    places,
    parking,
    legendEnabled: props.fishingLegendEnabled,
    onLegendCounts: props.onFishingLegendCounts,
  };
}

function backcountryLayerOptions(
  origin: string,
  props: Pick<Props, 'backcountryLegendEnabled' | 'onBackcountryLegendCounts'>,
) {
  return {
    legendEnabled: props.backcountryLegendEnabled,
    onLegendCounts: props.onBackcountryLegendCounts,
  };
}

const ROUTES = 'explore-routes';
const PINS = 'explore-pins';
const PIN_CLUSTERS = 'explore-pin-clusters';
const PIN_CLUSTER_COUNT = 'explore-pin-cluster-count';
const CLUSTER_MAX_ZOOM = 14;
const CLUSTER_RADIUS = 48;
const DEM = 'explore-dem';
const TILT_PITCH = 62;
const GESTURE_TILT_DEGREES = 6;

const SKY = {
  'sky-color': '#8fb8e8',
  'horizon-color': '#dbe9f6',
  'fog-color': '#e8eef4',
  'sky-horizon-blend': 0.6,
  'horizon-fog-blend': 0.7,
  'fog-ground-blend': 0.2,
} as const;

const libertyStyleCache = new Map<BasemapId, StyleSpecification>();

const terrainTileUrl = () => `${window.location.origin}/api/terrain/{z}/{x}/{y}`;

/** Fetches OpenFreeMap once, then composes Satellite / Topo / Hybrid. */
function basemapStyle(basemap: BasemapId): Promise<StyleSpecification | string> {
  const terrainTiles = terrainTileUrl();
  const next = fetch(OPENFREEMAP_STYLE_URL)
    .then((response) => {
      if (!response.ok) throw new Error(`OpenFreeMap ${response.status}`);
      return response.json() as Promise<StyleSpecification>;
    })
    .then((raw) => {
      libertyStyleCache.set(basemap, raw);
      const sharedDem =
        basemap === 'hybrid' ? ensureContourDem(terrainTiles).sharedDemProtocolUrl : undefined;
      return styleForBasemap(raw as never, basemap, terrainTiles, sharedDem) as unknown as StyleSpecification;
    })
    .catch(() => {
      if (basemap === 'hybrid') {
        const sharedDem = ensureContourDem(terrainTiles).sharedDemProtocolUrl;
        return hybridBasemapWithoutLabels() as unknown as StyleSpecification;
      }
      if (basemap === 'topo' || basemap === 'fishing' || basemap === 'backcountry') return topoRasterOnlyStyle() as unknown as StyleSpecification;
      if (basemap === 'satellite') return usgsRasterOnlyStyle(ESRI_WORLD_IMAGERY_TILES) as unknown as StyleSpecification;
      return OPENFREEMAP_STYLE_URL;
    });
  return next;
}

/** How far (pixels) from a tap a line still counts as tapped: a finger is blunter than a mouse. */
function clickReach(): number {
  return window.matchMedia('(pointer: coarse)').matches ? 24 : 12;
}

function addPinLayers(map: MlMap) {
  if (map.getSource(PINS)) return;
  map.addSource(PINS, {
    type: 'geojson',
    data: { type: 'FeatureCollection', features: [] },
    promoteId: 'id',
    cluster: true,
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

function addOverlay(map: MlMap, lines: MapFeatureCollection, threeD: boolean) {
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
  applyTerrain(map, threeD, false);
}

function applyTerrain(map: MlMap, on: boolean, ease: boolean) {
  if (on) {
    if (!map.getSource(DEM)) {
      map.addSource(DEM, {
        type: 'raster-dem',
        tiles: [`${window.location.origin}/api/terrain/{z}/{x}/{y}`],
        encoding: 'terrarium',
        tileSize: 256,
        maxzoom: 13,
        attribution: TERRAIN_ATTRIBUTION,
      });
    }
    map.setTerrain({ source: DEM, exaggeration: 1.05 });
    map.setSky(SKY);
    if (ease) map.easeTo({ pitch: TILT_PITCH, duration: 900 });
    return;
  }
  if (!ease) {
    map.setTerrain(null);
    return;
  }
  map.easeTo({ pitch: 0, bearing: 0, duration: 700 });
  map.once('moveend', () => map.setTerrain(null));
}

/** Every route line near a tap, as screen-pixel lines (topmost first). */
function routeCandidates(map: MlMap, data: ExploreData, point: { x: number; y: number }, reach: number): TrackCandidate[] {
  if (!map.getLayer('explore-route-hit')) return [];
  const features = map.queryRenderedFeatures(
    [[point.x - reach, point.y - reach], [point.x + reach, point.y + reach]],
    { layers: ['explore-route-hit'] },
  );
  const seen = new Set<string>();
  const out: TrackCandidate[] = [];
  features.forEach((feature, index) => {
    const id = feature.properties?.trackId;
    if (typeof id !== 'string' || seen.has(id)) return;
    seen.add(id);
    const coords = data.lines.get(id);
    if (!coords) return;
    out.push({ kind: 'route', id, order: index, line: coords.map((coord) => map.project(coord)) });
  });
  return out;
}

/** Visible markers (and route starts) as screen points, for working out piles. */
function screenItems(map: MlMap, items: MapItem[]): ScreenItem[] {
  return items.map((item) => {
    const projected = map.project([item.lng, item.lat]);
    return { kind: item.kind, id: item.id, x: projected.x, y: projected.y };
  });
}

export function fitPile(map: MlMap, data: ExploreData, members: PileMember[], bottomInset: number) {
  const bounds = new LngLatBounds();
  for (const member of members) {
    const item = findItem(data, member);
    if (item) bounds.extend([item.lng, item.lat]);
  }
  if (bounds.isEmpty()) return;
  map.fitBounds(bounds, {
    padding: { top: 96, bottom: Math.max(bottomInset + 200, 220), left: 48, right: 48 },
    maxZoom: 15,
    duration: 650,
  });
}

function focusSelection(map: MlMap, data: ExploreData, selection: Selection, duration: number, bottomInset: number) {
  if (!selection.fly) return;
  const item = findItem(data, selection);
  if (selection.kind === 'route') {
    const coords = data.lines.get(selection.id);
    if (coords && coords.length > 1) {
      const bounds = coords.reduce((box, coord) => box.extend(coord), new LngLatBounds(coords[0], coords[0]));
      const height = map.getContainer().clientHeight;
      map.fitBounds(bounds, {
        padding: { top: Math.min(120, Math.round(height * 0.1)), bottom: Math.max(bottomInset + 24, 56), left: 48, right: 48 },
        maxZoom: 15,
        duration,
      });
      return;
    }
  }
  if (!item) return;
  const zoom = Math.max(map.getZoom(), 13);
  if (selection.kind === 'photo' && bottomInset <= 0) {
    // Leave room above the photo for its popup card.
    const drop = Math.min(170, Math.round(map.getContainer().clientHeight * 0.24));
    map.easeTo({ center: [item.lng, item.lat], offset: [0, drop], zoom, duration });
    return;
  }
  map.easeTo({
    center: [item.lng, item.lat],
    zoom,
    padding: { top: 48, bottom: Math.max(bottomInset + 24, 56), left: 32, right: 32 },
    duration,
  });
}

type MarkerCtx = {
  data: ExploreData;
  items: MapItem[];
  activeKey: string | null;
  openKey: string | null;
  onTap: (item: MapItem) => void;
};

function markerElement(item: MapItem, index: number, ctx: MarkerCtx): HTMLButtonElement {
  const el = document.createElement('button');
  el.type = 'button';
  el.dataset.key = itemKey(item);
  el.dataset.active = ctx.activeKey === itemKey(item) ? 'true' : 'false';
  el.dataset.open = ctx.openKey === itemKey(item) ? 'true' : 'false';
  el.setAttribute('aria-label', item.title);
  el.style.zIndex = String(index);
  el.style.setProperty('--pin-color', item.color);
  const thumb = thumbSrc(item, 96);
  if (!thumb) return el;
  const face = document.createElement('span');
  face.className = 'explore-marker-face';
  el.className = 'explore-marker explore-marker-photo';
  face.style.backgroundImage = `url("${thumb}")`;
  el.append(face);
  el.addEventListener('click', (event) => {
    event.stopPropagation();
    ctx.onTap(item);
  });
  return el;
}

/** Photo thumbnails only; pins use the circle layer. */
function renderMarkers(map: MlMap, ctx: MarkerCtx, markers: Map<string, Marker>, force: boolean) {
  if (force) {
    markers.forEach((marker) => marker.remove());
    markers.clear();
  }
  const view = map.getBounds();
  const padLng = (view.getEast() - view.getWest()) * 0.25;
  const padLat = (view.getNorth() - view.getSouth()) * 0.25;
  const wanted = new Set<string>();
  ctx.items.forEach((item, index) => {
    if (item.kind !== 'photo' || !thumbSrc(item, 96)) return;
    if (item.lng < view.getWest() - padLng || item.lng > view.getEast() + padLng) return;
    if (item.lat < view.getSouth() - padLat || item.lat > view.getNorth() + padLat) return;
    const key = itemKey(item);
    wanted.add(key);
    if (markers.has(key)) return;
    markers.set(
      key,
      new Marker({ element: markerElement(item, index, ctx), anchor: 'center' }).setLngLat([item.lng, item.lat]).addTo(map),
    );
  });
  markers.forEach((marker, key) => {
    if (wanted.has(key)) return;
    marker.remove();
    markers.delete(key);
  });
}

function syncAttribution(map: MlMap, basemap: BasemapId, threeD: boolean) {
  const inner = map.getContainer().querySelector('.maplibregl-ctrl-attrib-inner');
  if (!inner) return;
  inner.textContent = mapCreditLine(basemap, map.getCenter(), { terrain3d: threeD });
}

function openDefaultView(map: MlMap, bottomInset: number) {
  fitNortheastHomeView(map, bottomInset);
}

function isBootPlaceholderStyle(map: MlMap): boolean {
  const layers = map.getStyle().layers ?? [];
  return layers.length <= 1 && layers.every((layer) => layer.type === 'background');
}

function fishingLayersOnMap(map: MlMap): string[] {
  return FISHING_INTERACTIVE_LAYER_IDS.filter((id) => Boolean(map.getLayer(id)));
}

function clickHitsFishingLayer(map: MlMap, point: { x: number; y: number }): boolean {
  const layers = fishingLayersOnMap(map);
  if (layers.length === 0) return false;
  return map.queryRenderedFeatures([point.x, point.y], { layers }).length > 0;
}

function backcountryLayersOnMap(map: MlMap): string[] {
  return BACKCOUNTRY_INTERACTIVE_LAYER_IDS.filter((id) => Boolean(map.getLayer(id)));
}

function clickHitsBackcountryLayer(map: MlMap, point: { x: number; y: number }): boolean {
  const layers = backcountryLayersOnMap(map);
  if (layers.length === 0) return false;
  return map.queryRenderedFeatures([point.x, point.y], { layers }).length > 0;
}

function rasterBasemap(props: Props): BasemapId {
  return rasterBasemapForLayers(props.basemap, props.baseMode ?? 'topo');
}

export function ExploreCanvas(props: Props) {
  const { items, lines, selection, highlight, pile, basemap, baseMode, fishingPlaces, fishingParking, threeD, bottomInset, scrub, replayActive } = props;
  const styleBasemap = rasterBasemapForLayers(basemap, baseMode ?? 'topo');
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<MlMap | null>(null);
  const readyRef = useRef(false);
  const persistentStyleRef = useRef(false);
  const markersRef = useRef(new Map<string, Marker>());
  const scrubMarkerRef = useRef<Marker | null>(null);
  const gestureRef = useRef(false);
  const selectedRouteRef = useRef<string | null>(null);
  const activePinRef = useRef<string | null>(null);
  const latest = useRef(props);
  // A deep-link already framed the camera; skip the first selection easeTo so it cannot zoom out or away.
  const holdSelectionFocus = useRef(false);
  useEffect(() => {
    latest.current = props;
  });

  const markerCtx = (): MarkerCtx => {
    const p = latest.current;
    const activeKey = p.selection && p.selection.kind !== 'route'
      ? itemKey(p.selection)
      : p.highlight ? itemKey(p.highlight) : null;
    return {
      data: p.data,
      items: p.items,
      activeKey,
      openKey: p.selection?.kind === 'photo' ? itemKey(p.selection) : null,
      onTap: (item) => {
        const map = mapRef.current;
        const now = latest.current;
        if (!map) return;
        const origin = map.project([item.lng, item.lat]);
        const members = pileAt(origin, item, screenItems(map, now.items), pileTolerancePx(map.getZoom()));
        if (members.length > 1) {
          now.onPile(members);
          fitPile(map, now.data, members, now.bottomInset);
          return;
        }
        now.onSelect({ kind: item.kind, id: item.id });
      },
    };
  };

  // Create the map once.
  useEffect(() => {
    const container = containerRef.current;
    if (!container || mapRef.current) return;
    if (!canUseWebGl2()) {
      latest.current.onMapError();
      return;
    }
    let map: MlMap;
    try {
      map = new MlMap({
        container,
        // The basemap effect swaps in the composed style immediately after mount.
        style: {
          version: 8,
          sources: {},
          layers: [{ id: 'background', type: 'background', paint: { 'background-color': MAP_LOADING_BACKGROUND } }],
        },
        center: latest.current.initialView
          ? [latest.current.initialView.lng, latest.current.initialView.lat]
          : [-73.2, 42.85],
        zoom: latest.current.initialView?.zoom ?? 6.5,
        maxZoom: ESRI_WORLD_IMAGERY_MAX_ZOOM,
        maxPitch: 80,
        attributionControl: { compact: true },
        transformRequest: (url, resourceType) => usgsRasterTransformRequest(url, resourceType) ?? { url },
      });
    } catch {
      latest.current.onMapError();
      return;
    }
    mapRef.current = map;
    map.setRenderWorldCopies(false);
    let cancelAttribCollapse = () => {};
    const syncHybridPerf = () => {
      const steep = map.getPitch() > 22;
      const visibility = steep ? 'none' : 'visible';
      for (const layer of map.getStyle().layers ?? []) {
        const { id } = layer;
        if (
          id.startsWith('bannquet-contour') ||
          id.startsWith('bannquet-hybrid-osm-') ||
          id === 'bannquet-hybrid-trails' ||
          id === 'bannquet-hybrid-catalog-peaks'
        ) {
          if (map.getLayer(id)) map.setLayoutProperty(id, 'visibility', visibility);
        }
      }
    };
    map.on('pitch', syncHybridPerf);
    map.on('error', (event) => {
      const msg = event.error?.message ?? String(event.error ?? '');
      if (/webgl|gpu|context/i.test(msg)) latest.current.onMapError();
    });

    let firstLoad = true;
    map.on('style.load', () => {
      const p = latest.current;
      if (isBootPlaceholderStyle(map)) return;
      try {
        applyBasemapOnMap(map, rasterBasemap(p));
      } catch {
        /* basemap layers optional until raster is added */
      }
      if (rasterBasemap(p) === 'hybrid') {
        const runOverlays = () => {
          try {
            applyHybridTopoOverlays(map, terrainTileUrl(), libertyStyleCache.get('hybrid') ?? null);
          } catch {
            /* imagery + hillshade still show */
          }
        };
        runOverlays();
        map.once('idle', runOverlays);
      }
      addOverlay(map, p.lines, p.threeD);
      try {
        syncFishingMapLayer(map, p.basemap === 'fishing', fishingLayerOptions(
          window.location.origin,
          p.fishingPlaces,
          p.fishingParking,
          p,
        ));
        syncBackcountryMapLayer(
          map,
          p.basemap === 'backcountry',
          window.location.origin,
          backcountryLayerOptions(window.location.origin, p),
        );
      } catch {
        /* optional */
      }
      (map.getSource(PINS) as GeoJSONSource | undefined)?.setData(communityPinClusterGeoJson(p.items));
      selectedRouteRef.current = null;
      activePinRef.current = null;
      syncSelectedRoute(map, p.selection);
      syncActivePin(map, p.selection, p.highlight);
      readyRef.current = true;
      p.onMap?.(map, true);
      syncAttribution(map, p.basemap, p.threeD);
      map.once('idle', () => {
        try {
          applyBasemapOnMap(map, rasterBasemap(latest.current));
          syncFishingMapLayer(map, latest.current.basemap === 'fishing', fishingLayerOptions(
            window.location.origin,
            latest.current.fishingPlaces,
            latest.current.fishingParking,
            latest.current,
          ));
          syncBackcountryMapLayer(
            map,
            latest.current.basemap === 'backcountry',
            window.location.origin,
            backcountryLayerOptions(window.location.origin, latest.current),
          );
        } catch {
          /* optional */
        }
        syncAttribution(map, latest.current.basemap, latest.current.threeD);
      });
      if (!firstLoad) return;
      firstLoad = false;
      renderMarkers(map, markerCtx(), markersRef.current, true);
      if (p.initialView) {
        jumpToMapView(map, p.initialView);
        if (p.selection) holdSelectionFocus.current = true;
      } else if (p.selection && findItem(p.data, p.selection)) {
        focusSelection(map, p.data, { ...p.selection, fly: true }, 0, p.bottomInset);
      } else {
        openDefaultView(map, p.bottomInset);
      }
      latest.current.onMapZoom?.(map.getZoom());
      const limit = panLimit(
        p.data.items
          .filter((item) => item.plottable)
          .map((item) => [item.lng, item.lat] as [number, number]),
      );
      map.setMaxBounds(limit);
      // setMaxBounds can nudge the camera; apply the deep link again so it always wins.
      if (p.initialView) jumpToMapView(map, p.initialView);
      if (p.threeD) applyTerrain(map, true, true);
      cancelAttribCollapse();
      cancelAttribCollapse = scheduleCompactAttributionCollapse(container);
    });

    const onPinTap = (event: { point: { x: number; y: number }; features?: GeoJSON.Feature[] }) => {
      const feature = event.features?.[0];
      const id = feature?.id ?? feature?.properties?.id;
      if (typeof id !== 'string') return;
      const p = latest.current;
      const item = findItem(p.data, { kind: 'pin', id });
      if (!item) return;
      const members = pileAt(
        event.point,
        { kind: 'pin', id },
        screenItems(map, p.items),
        pileTolerancePx(map.getZoom()),
      );
      if (members.length > 1) {
        p.onPile(members);
        fitPile(map, p.data, members, p.bottomInset);
        return;
      }
      p.onSelect({ kind: 'pin', id });
    };
    const onPinCluster = (event: { features?: GeoJSON.Feature[] }) => {
      const feature = event.features?.[0];
      const clusterId = feature?.properties?.cluster_id;
      const source = map.getSource(PINS) as GeoJSONSource | undefined;
      if (!source || clusterId == null || !feature?.geometry || feature.geometry.type !== 'Point') return;
      const coordinates = (feature.geometry as GeoJSON.Point).coordinates as [number, number];
      void source.getClusterExpansionZoom(Number(clusterId)).then((zoom) => {
        map.easeTo({ center: coordinates, zoom, duration: 500 });
      }).catch(() => {
        map.easeTo({ center: coordinates, zoom: map.getZoom() + 2, duration: 500 });
      });
    };
    map.on('click', PIN_CLUSTERS, onPinCluster);
    map.on('click', 'explore-pin-hit', onPinTap);
    map.on('mouseenter', PIN_CLUSTERS, () => { map.getCanvas().style.cursor = 'pointer'; });
    map.on('mouseleave', PIN_CLUSTERS, () => { map.getCanvas().style.cursor = ''; });
    map.on('click', (event) => {
      if (map.queryRenderedFeatures(event.point, { layers: ['explore-pin-hit'] }).length > 0) return;
      if (clickHitsFishingLayer(map, event.point)) return;
      if (clickHitsBackcountryLayer(map, event.point)) return;
      const p = latest.current;
      const reach = clickReach();
      const hit = nearestTrack(event.point, routeCandidates(map, p.data, event.point, reach), reach);
      if (!hit) {
        p.onSelect(null);
        return;
      }
      const members = pileAt(
        event.point,
        { kind: 'route', id: hit.id },
        screenItems(map, p.items),
        pileTolerancePx(map.getZoom()),
      );
      if (members.length > 1) {
        p.onPile(members);
        fitPile(map, p.data, members, p.bottomInset);
        return;
      }
      p.onSelect({ kind: 'route', id: hit.id });
    });
    map.on('mousemove', (event) => {
      const layers = [
        ...fishingLayersOnMap(map),
        ...backcountryLayersOnMap(map),
        'explore-route-hit',
        'explore-pin-hit',
      ].filter((id) => Boolean(map.getLayer(id)));
      if (layers.length === 0) return;
      const hovering = map.queryRenderedFeatures(event.point, { layers }).length > 0;
      map.getCanvas().style.cursor = hovering ? 'pointer' : '';
    });
    map.on('mouseenter', 'explore-pin-hit', () => { map.getCanvas().style.cursor = 'pointer'; });
    map.on('mouseleave', 'explore-pin-hit', () => { map.getCanvas().style.cursor = ''; });
    map.on('moveend', () => {
      renderMarkers(map, markerCtx(), markersRef.current, false);
      const now = latest.current;
      syncAttribution(map, now.basemap, now.threeD);
      now.onMapZoom?.(map.getZoom());
    });
    map.on('dragstart', (event) => {
      if (event.originalEvent) latest.current.onUserPan();
    });
    // Tilting by hand (right-click or Ctrl drag, two-finger tilt) is asking for 3D.
    map.on('pitch', (event) => {
      if (!event.originalEvent || latest.current.threeD || gestureRef.current) return;
      if (map.getPitch() < GESTURE_TILT_DEGREES) return;
      gestureRef.current = true;
      latest.current.onThreeDGesture();
    });
    const resize = new ResizeObserver(() => map.resize());
    resize.observe(container);

    const markers = markersRef.current;
    return () => {
      cancelAttribCollapse();
      resize.disconnect();
      markers.forEach((marker) => marker.remove());
      markers.clear();
      readyRef.current = false;
      latest.current.onMap?.(null, false);
      map.remove();
      mapRef.current = null;
    };

  }, []);

  // Basemap — setStyle once after init; later switches only toggle raster stacks.
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    let cancelled = false;

    const runHybridOverlays = () => {
      if (rasterBasemap(latest.current) !== 'hybrid') return;
      try {
        applyHybridTopoOverlays(map, terrainTileUrl(), libertyStyleCache.get('hybrid') ?? null);
      } catch {
        /* overlays optional */
      }
    };

    if (!persistentStyleRef.current) {
      void basemapStyle(styleBasemap).then((style) => {
        if (cancelled || !mapRef.current) return;
        readyRef.current = false;
        latest.current.onMap?.(map, false);
        map.setStyle(style, { diff: false });
        persistentStyleRef.current = true;
      });
      return () => {
        cancelled = true;
      };
    }

    try {
      applyBasemapOnMap(map, styleBasemap);
    } catch {
      /* optional */
    }
    syncAttribution(map, basemap, latest.current.threeD);
    runHybridOverlays();
    map.once('idle', () => {
      if (cancelled || !mapRef.current) return;
      try {
        applyBasemapOnMap(map, rasterBasemap(latest.current));
        syncFishingMapLayer(map, latest.current.basemap === 'fishing', fishingLayerOptions(
          window.location.origin,
          latest.current.fishingPlaces,
          latest.current.fishingParking,
          latest.current,
        ));
        syncBackcountryMapLayer(
          map,
          latest.current.basemap === 'backcountry',
          window.location.origin,
          backcountryLayerOptions(window.location.origin, latest.current),
        );
      } catch {
        /* optional */
      }
      syncAttribution(map, latest.current.basemap, latest.current.threeD);
      runHybridOverlays();
    });

    return () => {
      cancelled = true;
    };
  }, [basemap, baseMode, styleBasemap]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !readyRef.current) return;
    syncAttribution(map, basemap, threeD);
    try {
      syncFishingMapLayer(map, basemap === 'fishing', fishingLayerOptions(
        window.location.origin,
        fishingPlaces,
        fishingParking,
        props,
      ));
      syncBackcountryMapLayer(
        map,
        basemap === 'backcountry',
        window.location.origin,
        backcountryLayerOptions(window.location.origin, props),
      );
    } catch {
      /* optional */
    }
  }, [
    basemap,
    threeD,
    fishingPlaces,
    fishingParking,
    props.fishingLegendEnabled,
    props.backcountryLegendEnabled,
    props.onFishingLegendCounts,
    props.onBackcountryLegendCounts,
  ]);

  // 3D.
  const firstThreeD = useRef(true);
  useEffect(() => {
    if (firstThreeD.current) {
      firstThreeD.current = false;
      return;
    }
    const map = mapRef.current;
    if (!map || !readyRef.current) return;
    const ease = !gestureRef.current;
    gestureRef.current = false;
    if (threeD) applyTerrain(map, true, ease);
    else applyTerrain(map, false, true);
    syncAttribution(map, basemap, threeD);
  }, [threeD, basemap]);

  // Lines and markers follow the pills.
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !readyRef.current) return;
    (map.getSource(ROUTES) as GeoJSONSource | undefined)?.setData(lines);
    (map.getSource(PINS) as GeoJSONSource | undefined)?.setData(communityPinClusterGeoJson(items));
    selectedRouteRef.current = null;
    activePinRef.current = null;
    syncSelectedRoute(map, latest.current.selection);
    syncActivePin(map, latest.current.selection, latest.current.highlight);
    renderMarkers(map, markerCtx(), markersRef.current, true);

  }, [lines, items]);

  // Selected route draws thicker; the selected or highlighted marker lifts.
  function syncSelectedRoute(map: MlMap, next: Selection | null) {
    if (!map.getSource(ROUTES)) return;
    const id = next?.kind === 'route' ? next.id : null;
    if (selectedRouteRef.current === id) return;
    if (selectedRouteRef.current) map.setFeatureState({ source: ROUTES, id: selectedRouteRef.current }, { selected: false });
    if (id) map.setFeatureState({ source: ROUTES, id }, { selected: true });
    selectedRouteRef.current = id;
  }

  function syncActivePin(map: MlMap, selection: Selection | null, highlight: PileMember | null) {
    if (!map.getSource(PINS)) return;
    const activeId = selection?.kind === 'pin'
      ? selection.id
      : highlight?.kind === 'pin'
        ? highlight.id
        : null;
    if (activePinRef.current === activeId) return;
    if (activePinRef.current) map.setFeatureState({ source: PINS, id: activePinRef.current }, { active: false });
    if (activeId) map.setFeatureState({ source: PINS, id: activeId }, { active: true });
    activePinRef.current = activeId;
  }

  useEffect(() => {
    const map = mapRef.current;
    if (map && readyRef.current) {
      syncSelectedRoute(map, selection);
      syncActivePin(map, selection, highlight);
    }
    const ctx = markerCtx();
    markersRef.current.forEach((marker, key) => {
      const el = marker.getElement();
      el.dataset.active = key === ctx.activeKey ? 'true' : 'false';
      el.dataset.open = key === ctx.openKey ? 'true' : 'false';
    });
     
  }, [selection, highlight, items]);

  // A new deep link (client navigation from a page preview) always wins over the current view.
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !readyRef.current || !props.initialView) return;
    jumpToMapView(map, props.initialView);
    if (latest.current.selection) holdSelectionFocus.current = true;
    latest.current.onMapZoom?.(props.initialView.zoom);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- re-apply only when the deep-link camera changes
  }, [props.initialView?.lng, props.initialView?.lat, props.initialView?.zoom]);

  // Bring a selection into view.
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !readyRef.current || !selection || replayActive) return;
    if (holdSelectionFocus.current) {
      holdSelectionFocus.current = false;
      return;
    }
    focusSelection(map, latest.current.data, selection, 500, bottomInset);
  }, [selection, bottomInset, replayActive]);

  // Re-fit when a pile opens.
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !readyRef.current || !pile || pile.length < 2) return;
    fitPile(map, latest.current.data, pile, bottomInset);
  }, [pile, bottomInset]);

  // The dot that follows a finger along the elevation profile.
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (!scrub) {
      scrubMarkerRef.current?.remove();
      scrubMarkerRef.current = null;
      return;
    }
    if (!scrubMarkerRef.current) {
      const el = document.createElement('div');
      el.className = 'explore-scrub-dot';
      scrubMarkerRef.current = new Marker({ element: el, anchor: 'center' }).setLngLat([scrub.lng, scrub.lat]).addTo(map);
    }
    scrubMarkerRef.current.getElement().style.setProperty('--scrub-color', scrub.color);
    scrubMarkerRef.current.setLngLat([scrub.lng, scrub.lat]);
  }, [scrub]);

  // A selected photo opens as a card pinned to its spot.
  useEffect(() => {
    const map = mapRef.current;
    if (!map || selection?.kind !== 'photo') return;
    const item = findItem(latest.current.data, selection);
    if (!item) return;
    const node = document.createElement('div');
    const drop = Math.min(170, Math.round(map.getContainer().clientHeight * 0.24));
    node.style.setProperty('--card-max', `${Math.max(220, Math.round(map.getContainer().clientHeight / 2 + drop - 56))}px`);
    const root: Root = createRoot(node);
    root.render(<PhotoPopupCard item={item} onClose={() => latest.current.onSelect(null)} />);
    const popup = new Popup({
      closeButton: false,
      closeOnClick: false,
      offset: 0,
      maxWidth: 'none',
      className: 'explore-popup',
      anchor: 'bottom',
      focusAfterOpen: false,
    })
      .setLngLat([item.lng, item.lat])
      .setDOMContent(node)
      .addTo(map);

    // Keep the card inside the map sideways.
    const content = popup.getElement().querySelector<HTMLElement>('.maplibregl-popup-content');
    const keepOnScreen = () => {
      if (!content) return;
      content.style.translate = '0px 0px';
      const card = content.getBoundingClientRect();
      const view = map.getContainer().getBoundingClientRect();
      let dx = 0;
      if (card.left < view.left + 12) dx = view.left + 12 - card.left;
      else if (card.right > view.right - 12) dx = view.right - 12 - card.right;
      content.style.translate = `${Math.round(dx)}px 0px`;
    };
    // Scrolling over the card zooms the map, unless the card itself has more to scroll.
    const popupEl = popup.getElement();
    const passWheelToMap = (event: WheelEvent) => {
      const cardEl = popupEl.querySelector('article');
      if (cardEl && cardEl.scrollHeight > cardEl.clientHeight + 1) {
        const atTop = cardEl.scrollTop <= 0;
        const atBottom = cardEl.scrollTop + cardEl.clientHeight >= cardEl.scrollHeight - 1;
        if (event.deltaY < 0 ? !atTop : !atBottom) return;
      }
      event.preventDefault();
      map.getCanvasContainer().dispatchEvent(new WheelEvent('wheel', event));
    };
    popupEl.addEventListener('wheel', passWheelToMap, { passive: false });
    map.on('move', keepOnScreen);
    const watcher = new ResizeObserver(keepOnScreen);
    watcher.observe(node);
    requestAnimationFrame(keepOnScreen);
    return () => {
      map.off('move', keepOnScreen);
      popupEl.removeEventListener('wheel', passWheelToMap);
      watcher.disconnect();
      popup.remove();
      queueMicrotask(() => root.unmount());
    };
  }, [selection]);

  return <div ref={containerRef} className="explore-map isolate h-full w-full" />;
}
