'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  LngLatBounds,
  Map as MlMap,
  type GeoJSONSource,
  type LngLatLike,
  type MapLayerMouseEvent,
  type Popup,
  type StyleSpecification,
} from 'maplibre-gl';
import {
  GROUP_MAP_BASEMAPS,
  BASEMAP_LABELS,
  MAP_CENTER,
  OPENFREEMAP_ATTRIBUTION,
  TERRAIN_ATTRIBUTION,
  mapCreditLine,
  type BasemapId,
} from '@/lib/maps/map';
import { applyHybridTopoOverlays } from '@/lib/maps/map-hybrid-client';
import { ensureUsgsRasterOnMap } from '@/lib/maps/map-style';
import { ESRI_WORLD_IMAGERY_MAX_ZOOM } from '@/lib/maps/map';
import type { LoadedBasemapStyle } from '@/lib/maps/map-basemap-style';
import { terrainTileUrl } from '@/lib/maps/map-terrain';
import { fitNortheastHomeView } from '@/lib/maps/map-view';
import { usgsRasterTransformRequest } from '@/lib/usgs-raster-request';
import { LayersIcon } from '@/components/hub/Icons';
import { EmbeddedMapShell } from '@/components/map/EmbeddedMapShell';
import { openMapPopup } from '@/components/map/mount-popup';
import { leafFromProps, type MapLeaf } from '@/lib/maps/map-leaf';
import { mapLeafPopupModels } from '@/lib/maps/map-leaf-popup';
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
  const [mapFailed, setMapFailed] = useState(!canUseWebGl2());
  const [viewCenter, setViewCenter] = useState(MAP_CENTER);
  const libertyStyleRef = useRef<StyleSpecification | null>(null);
  const layerHandlersBoundRef = useRef(false);

  const mapOptions = useMemo(
    () => ({
      maxZoom: preview ? 14 : ESRI_WORLD_IMAGERY_MAX_ZOOM,
      pitch: 0,
      maxPitch: preview ? 0 : 75,
      transformRequest: (url: string, resourceType: import('maplibre-gl').ResourceType | undefined) =>
        usgsRasterTransformRequest(url, resourceType) ?? { url },
      dragRotate: !preview,
      touchPitch: !preview,
    }),
    [preview],
  );

  useEffect(() => {
    pointsRef.current = points;
    linesRef.current = lines;
    pickingRef.current = picking;
    onPickRef.current = onPick;
    onSelectRef.current = onSelect;
  }, [lines, onPick, onSelect, picking, points]);

  const lngLatFrom = (at: LngLatLike): { lng: number; lat: number } => {
    if (Array.isArray(at)) return { lng: at[0], lat: at[1] };
    if ('lng' in at) return { lng: at.lng, lat: at.lat };
    return { lng: at.lon, lat: at.lat };
  };

  const openLeafPopup = (map: MlMap, at: LngLatLike, leaves: Leaf[]) => {
    popupRef.current?.remove();
    if (leaves.length === 0) return;
    const models = mapLeafPopupModels(leaves);
    const point = lngLatFrom(at);
    popupRef.current = openMapPopup(map, point, models.length === 1 ? models[0]! : models);
  };

  const drawLayers = useCallback(
    (map: MlMap) => {
      try {
        ensureUsgsRasterOnMap(map, basemap);
      } catch {
        /* repaired on the next style load */
      }
      if (basemap === 'hybrid') {
        try {
          applyHybridTopoOverlays(
            map,
            terrainTileUrl(),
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
          tiles: [terrainTileUrl()],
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
    },
    [basemap, terrain, preview],
  );

  const bindLayerHandlers = useCallback(
    (map: MlMap) => {
      if (preview || layerHandlersBoundRef.current) return;
      layerHandlersBoundRef.current = true;

      const reveal = (at: LngLatLike, leaves: Leaf[]) => {
        const select = onSelectRef.current;
        if (!select) {
          openLeafPopup(map, at, leaves);
          return;
        }
        if (leaves.length === 0) return;
        select(leaves);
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
        const coords =
          geometry.type === 'Point' && Array.isArray(geometry.coordinates)
            ? (geometry.coordinates as [number, number])
            : ([event.lngLat.lng, event.lngLat.lat] as [number, number]);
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

      map.on('click', 'clusters', onCluster);
      map.on('click', 'pins', onPin);
      map.on('click', 'pin-dots-hit', onPin);
      map.on('click', 'routes', onRoute);
      map.on('mouseenter', 'clusters', () => {
        map.getCanvas().style.cursor = 'pointer';
      });
      map.on('mouseleave', 'clusters', () => {
        map.getCanvas().style.cursor = pickingRef.current ? 'crosshair' : '';
      });
      map.on('mouseenter', 'pins', () => {
        map.getCanvas().style.cursor = 'pointer';
      });
      map.on('mouseleave', 'pins', () => {
        map.getCanvas().style.cursor = pickingRef.current ? 'crosshair' : '';
      });
      map.on('mouseenter', 'pin-dots-hit', () => {
        map.getCanvas().style.cursor = 'pointer';
      });
      map.on('mouseleave', 'pin-dots-hit', () => {
        map.getCanvas().style.cursor = pickingRef.current ? 'crosshair' : '';
      });
      map.on('mouseenter', 'routes', () => {
        map.getCanvas().style.cursor = 'pointer';
      });
      map.on('mouseleave', 'routes', () => {
        map.getCanvas().style.cursor = pickingRef.current ? 'crosshair' : '';
      });
    },
    [preview],
  );

  const onStyleReady = useCallback(
    (map: MlMap, loaded: LoadedBasemapStyle) => {
      libertyStyleRef.current = loaded.openFreeMap;
      drawLayers(map);
      bindLayerHandlers(map);
    },
    [bindLayerHandlers, drawLayers],
  );

  const handleMap = useCallback(
    (map: MlMap | null) => {
      mapRef.current = map;
      onMap?.(map);
      if (!map) {
        layerHandlersBoundRef.current = false;
        popupRef.current?.remove();
        popupRef.current = null;
        return;
      }
      const onMoveEnd = () => {
        const c = map.getCenter();
        setViewCenter({ lng: c.lng, lat: c.lat });
      };
      map.on('moveend', onMoveEnd);
      map.on('click', (event) => {
        if (preview) return;
        const pick = onPickRef.current;
        const layers = ['clusters', 'pins', 'pin-dots', 'pin-dots-hit', 'routes'].filter((id) =>
          Boolean(map.getLayer(id)),
        );
        const hits = layers.length > 0 ? map.queryRenderedFeatures(event.point, { layers }) : [];
        if (!pickingRef.current && hits.length === 0) onSelectRef.current?.(null);
        if (!pickingRef.current || !pick) return;
        const blocked = hits.some((feature) => Number(feature.properties?.draft) !== 1);
        if (blocked) return;
        pick(event.lngLat.lng, event.lngLat.lat);
      });
    },
    [onMap, preview],
  );

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    drawLayers(map);
  }, [drawLayers, terrain]);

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
      <EmbeddedMapShell
        className={`h-full w-full ${picking ? 'cursor-crosshair' : ''}`}
        center={{ lng: focus?.lng ?? MAP_CENTER.lng, lat: focus?.lat ?? MAP_CENTER.lat }}
        zoom={focus?.zoom ?? (preview ? 6 : 8)}
        interactive={!preview}
        basemap={basemap}
        mapOptions={mapOptions}
        navigationVisualizePitch={!preview}
        onMap={handleMap}
        onStyleReady={onStyleReady}
        onFailed={() => setMapFailed(true)}
        failedFallback={null}
      />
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
