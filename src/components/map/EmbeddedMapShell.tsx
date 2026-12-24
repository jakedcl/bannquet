'use client';

import '@/lib/maps/maplibre-worker';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Map as MlMap, NavigationControl, type MapOptions } from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import { MAP_CENTER, type BasemapId } from '@/lib/maps/map';
import { loadEmbeddedBasemap } from '@/lib/maps/map-scene/embed';
import type { LoadedBasemapStyle } from '@/lib/maps/map-basemap-style';
import { canUseWebGl2 } from '@/lib/maps/map-webgl';
import { ensureRelatedLinksSlice } from '@/lib/maps/related-links-slice';
import { whenMapStyleReady } from '@/lib/maps/map-style-ready';

export type EmbeddedMapShellProps = {
  center: { lng: number; lat: number };
  zoom: number;
  className?: string;
  interactive?: boolean;
  basemap?: BasemapId;
  onMap?: (map: MlMap | null) => void;
  /** After the basemap style is applied (initial load and each basemap change). */
  onStyleReady?: (map: MlMap, loaded: LoadedBasemapStyle) => void;
  /** @deprecated Use `onStyleReady` (basemap applied) or `onMap` (instance created). */
  onMapLoad?: (map: MlMap) => void;
  /** MapLibre options besides container and style (center/zoom come from props). */
  mapOptions?: Omit<MapOptions, 'container' | 'style' | 'center' | 'zoom'>;
  navigationVisualizePitch?: boolean;
  failedFallback?: ReactNode;
  onFailed?: () => void;
};

/**
 * Lightweight MapLibre host for embedded maps (shore picker, places map, group replay, etc.).
 * Uses `loadEmbeddedBasemap`; callers add layers in `onStyleReady` or `onMap`.
 */
export function EmbeddedMapShell({
  center,
  zoom,
  className = 'h-full w-full',
  interactive = true,
  basemap = 'topo',
  onMap,
  onStyleReady,
  mapOptions,
  navigationVisualizePitch = false,
  failedFallback,
  onFailed,
  onMapLoad,
}: EmbeddedMapShellProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<MlMap | null>(null);
  const onMapRef = useRef(onMap);
  const onStyleReadyRef = useRef(onStyleReady);
  const onMapLoadRef = useRef(onMapLoad);
  const onFailedRef = useRef(onFailed);
  const mapOptionsRef = useRef(mapOptions);
  const [failed, setFailed] = useState(false);
  const [mapInstance, setMapInstance] = useState<MlMap | null>(null);

  useEffect(() => {
    mapOptionsRef.current = mapOptions;
  }, [mapOptions]);

  useEffect(() => {
    onFailedRef.current = onFailed;
  }, [onFailed]);

  useEffect(() => {
    onMapRef.current = onMap;
    onStyleReadyRef.current = onStyleReady;
    onMapLoadRef.current = onMapLoad;
  }, [onMap, onStyleReady, onMapLoad]);

  useEffect(() => {
    void ensureRelatedLinksSlice();
  }, []);

  useEffect(() => {
    const container = containerRef.current;
    if (!container || mapRef.current || failed) return;
    if (!canUseWebGl2()) {
      queueMicrotask(() => {
        setFailed(true);
        onFailedRef.current?.();
      });
      return;
    }

    let map: MlMap;
    try {
      map = new MlMap({
        container,
        style: { version: 8, sources: {}, layers: [] },
        center: [center.lng, center.lat],
        zoom,
        attributionControl: false,
        interactive,
        dragPan: interactive,
        scrollZoom: interactive,
        boxZoom: interactive,
        dragRotate: interactive && (mapOptionsRef.current?.dragRotate ?? false),
        keyboard: interactive,
        doubleClickZoom: interactive,
        touchZoomRotate: interactive,
        touchPitch: interactive && (mapOptionsRef.current?.touchPitch ?? false),
        ...mapOptionsRef.current,
      });
    } catch {
      queueMicrotask(() => {
        setFailed(true);
        onFailedRef.current?.();
      });
      return;
    }
    if (interactive) {
      map.addControl(new NavigationControl({ visualizePitch: navigationVisualizePitch }), 'top-right');
    }
    mapRef.current = map;
    setMapInstance(map);
    onMapRef.current?.(map);
    map.setRenderWorldCopies(false);
    map.on('error', (event) => {
      const msg = event.error?.message ?? String(event.error ?? '');
      if (/webgl|gpu|context/i.test(msg)) {
        setFailed(true);
        onFailedRef.current?.();
      }
    });
    requestAnimationFrame(() => map.resize());

    return () => {
      onMapRef.current?.(null);
      map.remove();
      mapRef.current = null;
      setMapInstance(null);
    };
  }, [center.lat, center.lng, zoom, interactive, failed, navigationVisualizePitch]);

  useEffect(() => {
    const map = mapInstance;
    if (!map) return;
    let cancelled = false;
    let onStyleLoaded: (() => void) | null = null;
    void loadEmbeddedBasemap(map, basemap).then((loaded) => {
      if (cancelled) return;
      onStyleLoaded = () => {
        if (cancelled) return;
        onMapLoadRef.current?.(map);
        onStyleReadyRef.current?.(map, loaded);
      };
      whenMapStyleReady(map, onStyleLoaded);
    });
    return () => {
      cancelled = true;
      if (onStyleLoaded) map.off('style.load', onStyleLoaded);
    };
  }, [mapInstance, basemap]);

  if (failed) {
    return (
      failedFallback ?? (
        <p className="p-3 text-sm font-bold text-ink-2">Map unavailable in this browser.</p>
      )
    );
  }

  return <div ref={containerRef} className={className} />;
}

export { MAP_CENTER };