'use client';

import '@/lib/maps/maplibre-worker';
import { useEffect, useRef, useState } from 'react';
import { Map as MlMap, NavigationControl } from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import { MAP_CENTER } from '@/lib/maps/map';
import { loadEmbeddedBasemap } from '@/lib/maps/map-scene/embed';
import { canUseWebGl2 } from '@/lib/maps/map-webgl';

type Props = {
  center: { lng: number; lat: number };
  zoom: number;
  className?: string;
  onMapLoad?: (map: MlMap) => void;
  interactive?: boolean;
};

/**
 * Lightweight MapLibre host for embedded maps (shore picker, places map, etc.).
 * Uses the same basemap loader as GroupMap; callers add scene layers in `onMapLoad`.
 */
export function EmbeddedMapShell({
  center,
  zoom,
  className = 'h-full w-full',
  onMapLoad,
  interactive = true,
}: Props) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<MlMap | null>(null);
  const onMapLoadRef = useRef(onMapLoad);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    onMapLoadRef.current = onMapLoad;
  }, [onMapLoad]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container || mapRef.current || failed) return;
    if (!canUseWebGl2()) {
      queueMicrotask(() => setFailed(true));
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
        dragRotate: false,
        keyboard: interactive,
        doubleClickZoom: interactive,
        touchZoomRotate: interactive,
        touchPitch: false,
      });
    } catch {
      queueMicrotask(() => setFailed(true));
      return;
    }
    if (interactive) map.addControl(new NavigationControl({ visualizePitch: false }), 'top-right');
    mapRef.current = map;

    void loadEmbeddedBasemap(map, 'topo').then(() => {
      onMapLoadRef.current?.(map);
    });

    requestAnimationFrame(() => map.resize());

    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, [center.lat, center.lng, zoom, interactive, failed]);

  if (failed) {
    return (
      <p className="p-3 text-sm font-bold text-ink-2">
        Map unavailable in this browser.
      </p>
    );
  }

  return <div ref={containerRef} className={className} />;
}

export { MAP_CENTER };