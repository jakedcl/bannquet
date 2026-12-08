'use client';

import { useEffect, useRef, useState } from 'react';
import {
  LngLatBounds,
  Map as MlMap,
  NavigationControl,
  Popup,
  setWorkerUrl,
  type GeoJSONSource,
  type LngLatLike,
  type MapLayerMouseEvent,
  type StyleSpecification,
} from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';

// Turbopack rewrites import.meta.url, so MapLibre looks for its worker next to
// the page chunk and gets HTML back. Serve the real worker as a static file.
setWorkerUrl('/maplibre-gl-worker.mjs');
import {
  GROUP_MAP_BASEMAPS,
  BASEMAP_LABELS,
  MAP_CENTER,
  OPENFREEMAP_ATTRIBUTION,
  OPENFREEMAP_STYLE_URL,
  TERRAIN_ATTRIBUTION,
  clusterHeading,
  mapCreditLine,
  type BasemapId,
} from '@/lib/maps/map';
import { ensureContourDem } from '@/lib/maps/map-contour';
import { applyHybridTopoOverlays } from '@/lib/maps/map-hybrid-client';
import {
  ensureUsgsRasterOnMap,
  hybridBasemapWithoutLabels,
  styleForBasemap,
  topoRasterOnlyStyle,
  usgsRasterOnlyStyle,
} from '@/lib/maps/map-style';
import { ESRI_WORLD_IMAGERY_MAX_ZOOM, ESRI_WORLD_IMAGERY_TILES } from '@/lib/maps/map';
import { fitNortheastHomeView } from '@/lib/maps/map-view';
import { usgsRasterTransformRequest } from '@/lib/usgs-raster-request';
import { LayersIcon } from '@/components/hub/Icons';
import { leafFromProps, leafMeta, type MapLeaf } from '@/lib/maps/map-leaf';
import type { MapFeatureCollection } from '@/lib/posts';
import { canUseWebGl2 } from '@/lib/maps/map-webgl';
import {
  mapPinDotFill,
  mapPinDotHitRadius,
  mapPinDotRadius,
  mapPinDotStrokeWidth,
} from '@/lib/maps/map-pin-dot';
import { exploreRouteCasingWidth, groupMapRouteLineWidth } from '@/lib/maps/map-route-line-width';

type Leaf = MapLeaf;

type Props = {
  points: MapFeatureCollection;
  lines: MapFeatureCollection;
  focus?: { lng: number; lat: number; zoom?: number } | null;
  picking?: boolean;
  onPick?: (lng: number, lat: number) => void;
  className?: string;
  preview?: boolean;
  /** Show what was tapped in your own panel instead of a popup. Null means the empty map was tapped. */
  onSelect?: (leaves: MapLeaf[] | null) => void;
  /** Where the map credit sits, as position classes. */
  creditClassName?: string;
  /** Optional controlled 3D terrain toggle (route replay exit must match this). */
  terrain3d?: boolean;
  onTerrain3dChange?: (value: boolean) => void;
  /** Fires when the MapLibre instance is created or torn down. */
  onMap?: (map: MlMap | null) => void;
};

function fitPins(map: MlMap, points: MapFeatureCollection) {
  const coords: [number, number][] = [];
  for (const feature of points.features) {
    if (feature.geometry.type !== 'Point') continue;
    const [lng, lat] = feature.geometry.coordinates;
    if (typeof lng === 'number' && typeof lat === 'number') coords.push([lng, lat]);
  }
  if (coords.length === 0) {
    fitNortheastHomeView(map);
    return;
  }
  if (coords.length === 1) {
    map.jumpTo({ center: coords[0], zoom: 10 });
    return;
  }
  const bounds = coords.reduce((box, coord) => box.extend(coord), new LngLatBounds(coords[0], coords[0]));
  const [west, south, east, north] = [bounds.getWest(), bounds.getSouth(), bounds.getEast(), bounds.getNorth()];
  const span = Math.max(east - west, north - south);
  if (span > 18 || west < -95 || east > -62 || south < 34 || north > 49) {
    fitNortheastHomeView(map);
    return;
  }
  map.fitBounds(bounds, { padding: 24, maxZoom: 11, animate: false });
}

function popupNode(leaves: Leaf[]): HTMLElement {
  const root = document.createElement('div');
  root.className = 'space-y-2 text-[15px] leading-snug';
  const heading = document.createElement('p');
  heading.className = 'pr-10 text-sm font-bold uppercase';
  heading.textContent = clusterHeading(leaves.map((leaf) => leaf.kind));
  root.append(heading);
  for (const leaf of leaves) {
    const link = document.createElement('a');
    link.href = leaf.href;
    link.className = 'block bg-white p-2 well';
    const title = document.createElement('span');
    title.className = 'block text-sm font-bold';
    const swatch = document.createElement('span');
    swatch.className = 'mr-2 inline-block h-2 w-2';
    swatch.style.background = leaf.color;
    title.append(swatch, document.createTextNode(leaf.title));
    const meta = document.createElement('span');
    meta.className = 'mt-1 block text-sm text-ink-2';
    meta.textContent = leafMeta(leaf);
    link.append(title, meta);
    root.append(link);
  }
  return root;
}

function showPopup(map: MlMap, popupRef: { current: Popup | null }, lngLat: LngLatLike, leaves: Leaf[]) {
  popupRef.current?.remove();
  if (leaves.length === 0) return;
  const popup = new Popup({
    closeButton: true,
    closeOnClick: true,
    maxWidth: '22rem',
    className: 'bnqt-popup',
    offset: 12,
  })
    .setLngLat(lngLat)
    .setDOMContent(popupNode(leaves))
    .addTo(map);
  popupRef.current = popup;
  popup.on('close', () => {
    if (popupRef.current === popup) popupRef.current = null;
  });
}

function leafFromFeature(feature: { geometry: unknown; properties?: GeoJSON.GeoJsonProperties }): Leaf | null {
  const geometry = feature.geometry as { type?: string; coordinates?: unknown };
  const props = (feature.properties ?? {}) as Record<string, unknown>;
  if (geometry.type !== 'Point' || !Array.isArray(geometry.coordinates)) return null;
  const [lng, lat] = geometry.coordinates as number[];
  if (typeof lng !== 'number' || typeof lat !== 'number') return null;
  return leafFromProps(props, lng, lat);
}

export default function GroupMap({
  points,
  lines,
  focus = null,
  picking = false,
  onPick,
  className = '',
  preview = false,
  onSelect,
  creditClassName = 'bottom-2 right-2',
  terrain3d: terrain3dProp,
  onTerrain3dChange,
  onMap,
}: Props) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<MlMap | null>(null);
  const pointsRef = useRef(points);
  const linesRef = useRef(lines);
  const pickingRef = useRef(picking);
  const onPickRef = useRef(onPick);
  const onSelectRef = useRef(onSelect);
  const [basemap, setBasemap] = useState<BasemapId>('topo');
  const [layersOpen, setLayersOpen] = useState(false);
  const controlsRef = useRef<HTMLDivElement | null>(null);
  const [terrainInternal, setTerrainInternal] = useState(false);
  const terrain = terrain3dProp ?? terrainInternal;
  const setTerrain = (value: boolean | ((prev: boolean) => boolean)) => {
    const next = typeof value === 'function' ? value(terrain) : value;
    if (onTerrain3dChange) onTerrain3dChange(next);
    else setTerrainInternal(next);
  };
  const popupRef = useRef<Popup | null>(null);
  const [mapFailed, setMapFailed] = useState(false);
  const [viewCenter, setViewCenter] = useState(MAP_CENTER);
  const libertyStyleRef = useRef<StyleSpecification | null>(null);

  useEffect(() => {
    pointsRef.current = points;
    linesRef.current = lines;
    pickingRef.current = picking;
    onPickRef.current = onPick;
    onSelectRef.current = onSelect;
  }, [lines, onPick, onSelect, picking, points]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container || mapRef.current || mapFailed) return;
    if (!canUseWebGl2()) {
      queueMicrotask(() => setMapFailed(true));
      return;
    }

    let map: MlMap;
    try {
      map = new MlMap({
      container,
      style: OPENFREEMAP_STYLE_URL,
      center: [focus?.lng ?? MAP_CENTER.lng, focus?.lat ?? MAP_CENTER.lat],
      zoom: focus?.zoom ?? (preview ? 6 : 8),
      maxZoom: preview ? 14 : ESRI_WORLD_IMAGERY_MAX_ZOOM,
      pitch: 0,
      maxPitch: preview ? 0 : 75,
      attributionControl: false,
      interactive: !preview,
      dragPan: !preview,
      scrollZoom: !preview,
      boxZoom: !preview,
      dragRotate: !preview,
      keyboard: !preview,
      doubleClickZoom: !preview,
      touchZoomRotate: !preview,
      touchPitch: !preview,
      transformRequest: (url, resourceType) => usgsRasterTransformRequest(url, resourceType) ?? { url },
      });
    } catch {
      queueMicrotask(() => setMapFailed(true));
      return;
    }
    if (!preview) map.addControl(new NavigationControl({ visualizePitch: true }), 'top-right');
    mapRef.current = map;
    onMap?.(map);
    map.setRenderWorldCopies(false);
    map.on('error', (event) => {
      const msg = event.error?.message ?? String(event.error ?? '');
      if (/webgl|gpu|context/i.test(msg)) setMapFailed(true);
    });
    requestAnimationFrame(() => map.resize());
    const onMoveEnd = () => {
      const c = map.getCenter();
      setViewCenter({ lng: c.lng, lat: c.lat });
    };
    map.on('moveend', onMoveEnd);

    map.on('click', (event) => {
      if (preview) return;
      const pick = onPickRef.current;
      const layers = ['clusters', 'pins', 'pin-dots', 'pin-dots-hit', 'routes'].filter((id) => Boolean(map.getLayer(id)));
      const hits = layers.length > 0 ? map.queryRenderedFeatures(event.point, { layers }) : [];
      if (!pickingRef.current && hits.length === 0) onSelectRef.current?.(null);
      if (!pickingRef.current || !pick) return;
      const blocked = hits.some((feature) => Number(feature.properties?.draft) !== 1);
      if (blocked) return;
      pick(event.lngLat.lng, event.lngLat.lat);
    });

    return () => {
      map.off('moveend', onMoveEnd);
      popupRef.current?.remove();
      popupRef.current = null;
      map.remove();
      mapRef.current = null;
      onMap?.(null);
    };
  }, [focus?.lat, focus?.lng, focus?.zoom, preview, onMap]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    let cancelled = false;

    async function applyStyle() {
      if (!map) return;
      const terrainTiles = `${window.location.origin}/api/terrain/{z}/{x}/{y}`;
      try {
        const response = await fetch(OPENFREEMAP_STYLE_URL);
        if (!response.ok) throw new Error(`OpenFreeMap ${response.status}`);
        const raw = (await response.json()) as StyleSpecification;
        if (cancelled) return;
        libertyStyleRef.current = raw;
        const sharedDem =
          basemap === 'hybrid' ? ensureContourDem(terrainTiles).sharedDemProtocolUrl : undefined;
        map.setStyle(styleForBasemap(raw, basemap, terrainTiles, sharedDem) as StyleSpecification, {
          diff: false,
        });
      } catch {
        if (cancelled) return;
        if (basemap === 'hybrid') {
          const sharedDem = ensureContourDem(terrainTiles).sharedDemProtocolUrl;
          libertyStyleRef.current = null;
          map.setStyle(hybridBasemapWithoutLabels() as StyleSpecification);
          return;
        }
        if (basemap === 'topo') {
          map.setStyle(topoRasterOnlyStyle() as StyleSpecification);
          return;
        }
        if (basemap === 'satellite') {
          map.setStyle(usgsRasterOnlyStyle(ESRI_WORLD_IMAGERY_TILES) as StyleSpecification);
          return;
        }
        map.setStyle(OPENFREEMAP_STYLE_URL);
      }
    }

    void applyStyle();
    return () => {
      cancelled = true;
    };
  }, [basemap]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const draw = () => {
      try {
        ensureUsgsRasterOnMap(map, basemap);
      } catch {
        /* repaired on the next style load */
      }
      const origin = window.location.origin;
      if (basemap === 'hybrid') {
        try {
          applyHybridTopoOverlays(
            map,
            `${origin}/api/terrain/{z}/{x}/{y}`,
            libertyStyleRef.current,
          );
        } catch {
          /* imagery + hillshade remain */
        }
      }
      if (map.getLayer('route-casing')) map.removeLayer('route-casing');
      if (map.getLayer('routes')) map.removeLayer('routes');
      if (map.getLayer('cluster-count')) map.removeLayer('cluster-count');
      if (map.getLayer('clusters')) map.removeLayer('clusters');
      if (map.getLayer('pin-dots-hit')) map.removeLayer('pin-dots-hit');
      if (map.getLayer('pin-dots')) map.removeLayer('pin-dots');
      if (map.getLayer('pins')) map.removeLayer('pins');
      if (map.getSource('routes')) map.removeSource('routes');
      if (map.getSource('places')) map.removeSource('places');
      if (map.getSource('terrain')) map.removeSource('terrain');

      if (terrain) {
        map.addSource('terrain', {
          type: 'raster-dem',
          tiles: [`${origin}/api/terrain/{z}/{x}/{y}`],
          encoding: 'terrarium',
          tileSize: 256,
          maxzoom: 15,
          attribution: TERRAIN_ATTRIBUTION,
        });
        map.setTerrain({ source: 'terrain', exaggeration: 1.05 });
        map.easeTo({ pitch: 62, duration: 600 });
        map.dragRotate.enable();
        map.touchZoomRotate.enableRotation();
      } else if (!preview) {
        map.setTerrain(null);
        map.easeTo({ pitch: 0, bearing: 0, duration: 400 });
      } else {
        map.setTerrain(null);
      }

      map.addSource('routes', { type: 'geojson', data: linesRef.current });
      // Lines are not filtered by pin visibility. Clustering and the viewport
      // query only describe point markers, and a line has to draw when any
      // part of it is on screen. There are few tracks, so they all stay loaded.
      map.addLayer({
        id: 'route-casing',
        type: 'line',
        source: 'routes',
        filter: ['==', ['geometry-type'], 'LineString'],
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: {
          'line-color': '#1a1714',
          'line-opacity': 0.92,
          'line-width': exploreRouteCasingWidth(),
        },
      });
      map.addLayer({
        id: 'routes',
        type: 'line',
        source: 'routes',
        filter: ['==', ['geometry-type'], 'LineString'],
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: { 'line-color': ['get', 'color'], 'line-width': groupMapRouteLineWidth(), 'line-opacity': 0.9 },
      });
      map.addSource('places', {
        type: 'geojson',
        data: pointsRef.current,
        cluster: true,
        clusterRadius: 48,
        clusterMaxZoom: 14,
      });
      map.addLayer({
        id: 'clusters',
        type: 'circle',
        source: 'places',
        filter: ['has', 'point_count'],
        paint: {
          'circle-color': '#1a1a1a',
          'circle-radius': ['step', ['get', 'point_count'], 16, 8, 20, 20, 26],
          'circle-stroke-width': 2,
          'circle-stroke-color': '#f4f1ea',
        },
      });
      map.addLayer({
        id: 'cluster-count',
        type: 'symbol',
        source: 'places',
        filter: ['has', 'point_count'],
        layout: {
          'text-field': ['get', 'point_count_abbreviated'],
          'text-font': ['Noto Sans Bold'],
          'text-size': 13,
        },
        paint: { 'text-color': '#ffffff' },
      });
      map.addLayer({
        id: 'pins',
        type: 'circle',
        source: 'places',
        filter: ['all', ['!', ['has', 'point_count']], ['!=', ['get', 'kind'], 'pin']],
        paint: {
          'circle-color': ['get', 'color'],
          'circle-radius': 7,
          'circle-stroke-width': 2,
          'circle-stroke-color': '#ffffff',
        },
      });
      map.addLayer({
        id: 'pin-dots-hit',
        type: 'circle',
        source: 'places',
        filter: ['all', ['!', ['has', 'point_count']], ['==', ['get', 'kind'], 'pin']],
        paint: { 'circle-radius': mapPinDotHitRadius(), 'circle-opacity': 0, 'circle-color': '#000000' },
      });
      map.addLayer({
        id: 'pin-dots',
        type: 'circle',
        source: 'places',
        filter: ['all', ['!', ['has', 'point_count']], ['==', ['get', 'kind'], 'pin']],
        paint: {
          'circle-color': mapPinDotFill(),
          'circle-radius': mapPinDotRadius(),
          'circle-stroke-width': mapPinDotStrokeWidth(),
          'circle-stroke-color': '#ffffff',
        },
      });
      if (preview) fitPins(map, pointsRef.current);
    };

    const reveal = (at: LngLatLike, leaves: Leaf[]) => {
      const select = onSelectRef.current;
      if (!select) {
        showPopup(map, popupRef, at, leaves);
        return;
      }
      if (leaves.length === 0) return;
      select(leaves);
      // Keep the tapped spot clear of the sheet (bottom on a phone, left panel from md up).
      const box = map.getContainer();
      const wide = box.clientWidth >= 768;
      map.easeTo({
        center: at,
        offset: wide ? [190, 0] : [0, -Math.round(box.clientHeight * 0.25)],
        duration: 400,
      });
    };

    const onCluster = async (event: MapLayerMouseEvent) => {
      if (preview || pickingRef.current) return;
      const feature = event.features?.[0];
      const clusterId = feature?.properties?.cluster_id;
      const source = map.getSource('places') as GeoJSONSource | undefined;
      if (!source || clusterId == null || !feature) return;
      const children = await source.getClusterLeaves(Number(clusterId), 40, 0);
      const leaves = children.map(leafFromFeature).filter((leaf): leaf is Leaf => Boolean(leaf));
      const geometry = feature.geometry as { type?: string; coordinates?: unknown };
      const coords = geometry.type === 'Point' && Array.isArray(geometry.coordinates)
        ? geometry.coordinates as [number, number]
        : [event.lngLat.lng, event.lngLat.lat] as [number, number];
      reveal(coords, leaves);
    };
    const onPin = (event: MapLayerMouseEvent) => {
      if (preview || pickingRef.current) return;
      const feature = event.features?.[0];
      if (!feature) return;
      const leaf = leafFromFeature(feature);
      if (!leaf) return;
      reveal([leaf.lng, leaf.lat], [leaf]);
    };
    const onRoute = (event: MapLayerMouseEvent) => {
      if (preview || pickingRef.current) return;
      const feature = event.features?.[0];
      if (!feature) return;
      const props = (feature.properties ?? {}) as Record<string, unknown>;
      const leaf = leafFromProps(props, event.lngLat.lng, event.lngLat.lat);
      reveal(event.lngLat, [leaf]);
    };

    map.on('style.load', draw);
    if (map.isStyleLoaded()) draw();
    if (preview) {
      return () => {
        popupRef.current?.remove();
        map.off('style.load', draw);
      };
    }
    map.on('click', 'clusters', onCluster);
    map.on('click', 'pins', onPin);
    map.on('click', 'pin-dots-hit', onPin);
    map.on('click', 'routes', onRoute);
    map.on('mouseenter', 'clusters', () => { map.getCanvas().style.cursor = 'pointer'; });
    map.on('mouseleave', 'clusters', () => { map.getCanvas().style.cursor = picking ? 'crosshair' : ''; });
    map.on('mouseenter', 'pins', () => { map.getCanvas().style.cursor = 'pointer'; });
    map.on('mouseleave', 'pins', () => { map.getCanvas().style.cursor = picking ? 'crosshair' : ''; });
    map.on('mouseenter', 'pin-dots-hit', () => { map.getCanvas().style.cursor = 'pointer'; });
    map.on('mouseleave', 'pin-dots-hit', () => { map.getCanvas().style.cursor = picking ? 'crosshair' : ''; });
    map.on('mouseenter', 'routes', () => { map.getCanvas().style.cursor = 'pointer'; });
    map.on('mouseleave', 'routes', () => { map.getCanvas().style.cursor = picking ? 'crosshair' : ''; });

    return () => {
      popupRef.current?.remove();
      map.off('style.load', draw);
      map.off('click', 'clusters', onCluster);
      map.off('click', 'pins', onPin);
      map.off('click', 'pin-dots-hit', onPin);
      map.off('click', 'routes', onRoute);
    };
  }, [terrain, basemap, picking, preview, mapFailed]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map?.getSource('places')) return;
    (map.getSource('places') as GeoJSONSource).setData(points);
    (map.getSource('routes') as GeoJSONSource).setData(lines);
    if (preview) fitPins(map, points);
  }, [points, lines, preview]);

  // Escape closes an open popup, like the layers menu.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || !popupRef.current) return;
      popupRef.current.remove();
      popupRef.current = null;
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    if (!layersOpen) return;
    const close = (event: PointerEvent) => {
      if (!controlsRef.current?.contains(event.target as Node)) setLayersOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setLayersOpen(false);
    };
    document.addEventListener('pointerdown', close);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', close);
      document.removeEventListener('keydown', onKey);
    };
  }, [layersOpen]);

  const attribution = mapCreditLine(basemap, viewCenter, { terrain3d: terrain });

  if (mapFailed) {
    return (
      <div className={`flex h-full min-h-48 w-full flex-col items-center justify-center border border-brown/40 bg-surface-gray/90 p-4 text-center ${className}`}>
        <p className="text-sm font-bold text-ink">Map unavailable</p>
        <p className="mt-2 max-w-md text-sm text-ink">
          This browser cannot use WebGL2, so the interactive map did not start. Lists, weather, and other pages still
          work. Try another browser or enable hardware acceleration.
        </p>
      </div>
    );
  }

  return (
    <div className={`relative h-full w-full ${className}`}>
      <div ref={containerRef} className={`h-full w-full ${picking ? 'cursor-crosshair' : ''}`} />
      {preview ? (
        <p className="pointer-events-none absolute bottom-1 left-1 z-10 max-w-[70%] truncate text-xs text-ink">
          {OPENFREEMAP_ATTRIBUTION}
        </p>
      ) : null}
      {preview ? null : (
      <div ref={controlsRef} className="map-controls hub-bar absolute right-2.5 top-[10.25rem] z-10 flex flex-col items-end gap-2">
        <div className="relative">
          <button
            type="button"
            aria-label="Map layers"
            aria-expanded={layersOpen}
            aria-haspopup="menu"
            onClick={() => setLayersOpen((open) => !open)}
            className={`btn ui-press flex h-11 w-11 items-center justify-center !p-0 text-ink ${layersOpen ? 'btn-yellow' : ''}`}
          >
            <LayersIcon className="h-5 w-5" />
          </button>
          {layersOpen ? (
            <div role="menu" aria-label="Map layers" className="ui-panel ui-sheet-in absolute right-full top-0 z-20 mr-2 flex min-w-40 flex-col gap-1 p-1">
              {GROUP_MAP_BASEMAPS.map((id) => (
                <button
                  key={id}
                  type="button"
                  role="menuitemradio"
                  aria-checked={basemap === id}
                  onClick={() => {
                    setBasemap(id);
                    setLayersOpen(false);
                  }}
                  className={`btn flex min-h-11 items-center !px-3 !py-0 text-left text-sm font-bold uppercase ${basemap === id ? 'btn-yellow' : 'text-ink'}`}
                >
                  {BASEMAP_LABELS[id]}
                </button>
              ))}
            </div>
          ) : null}
        </div>
        <button
          type="button"
          aria-pressed={terrain}
          onClick={() => {
            setLayersOpen(false);
            setTerrain((value) => !value);
          }}
          className={`btn ui-press flex h-11 w-11 items-center justify-center !p-0 text-sm font-bold ${terrain ? 'btn-green' : 'text-ink'}`}
        >
          3D
        </button>
      </div>
      )}
      {preview ? null : (
        <p className={`hub-bar pointer-events-none absolute z-10 max-w-[min(70%,28rem)] truncate bg-white/85 px-1.5 py-0.5 text-xs text-ink ${creditClassName}`}>
          {attribution}
        </p>
      )}
      {picking ? (
        <p className="hub-bar btn-yellow pointer-events-none absolute left-1/2 top-3 z-10 -translate-x-1/2 px-3 py-1.5 text-sm font-bold uppercase">
          Tap the map to drop a pin
        </p>
      ) : null}
    </div>
  );
}
