'use client';

import 'maplibre-gl/dist/maplibre-gl.css';
import '@/lib/maps/maplibre-worker';
import { Map as MlMap } from 'maplibre-gl';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import {
  ESRI_WORLD_IMAGERY_MAX_ZOOM,
  MAP_LOADING_BACKGROUND,
  mapCreditLine,
  type BasemapId,
} from '@/lib/maps/map';
import { loadBasemapStyle } from '@/lib/maps/map-basemap-style';
import { loadMapBaseMode, persistMapBaseMode, type MapBaseMode } from '@/lib/maps/map-base-mode';
import { applyHybridTopoOverlays } from '@/lib/maps/map-hybrid-client';
import { applyMapTerrain, terrainTileUrl } from '@/lib/maps/map-terrain';
import { fitNortheastHomeView, jumpToMapView, type MapView } from '@/lib/maps/map-view';
import { scheduleCompactAttributionCollapse } from '@/lib/maps/overlay-layout';
import { applyBasemapOnMap } from '@/lib/maps/map-style';
import { usgsRasterTransformRequest } from '@/lib/usgs-raster-request';
import { ensureMapPinIconSprites, resetMapPinIconSprites } from '@/lib/maps/map-pin-icon-sprite';
import type { StyleSpecification } from 'maplibre-gl';

const HOST_DEM = 'host-dem';
const TILT_PITCH = 62;
const GESTURE_TILT_DEGREES = 6;
const HOME_ZOOM = 6.5;
const HOME_CENTER: [number, number] = [-73.2, 42.85];

/** Layer ids a screen's layers are drawn between: the imagery goes under HOST_OVERLAY_FLOOR, screens go under HOST_OVERLAY_TOP. */
export const HOST_OVERLAY_FLOOR = 'host-overlay-floor';
export const HOST_OVERLAY_TOP = 'host-overlay-top';
const HOST_EMPTY_SOURCE = 'host-overlay-empty';

/**
 * Two empty layers that mark where overlays live. Without them the Satellite and Hybrid imagery has nothing to
 * sit under and is drawn on top of a screen's layers.
 */
function addOverlayMarkers(map: MlMap): void {
  if (!map.getSource(HOST_EMPTY_SOURCE)) {
    map.addSource(HOST_EMPTY_SOURCE, { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
  }
  for (const id of [HOST_OVERLAY_FLOOR, HOST_OVERLAY_TOP]) {
    if (!map.getLayer(id)) map.addLayer({ id, type: 'circle', source: HOST_EMPTY_SOURCE });
  }
}

/**
 * What a map screen gets from the host. The host owns the one MapLibre map and the things every map shares
 * (the Topo / Satellite / Hybrid look, 3D, the credit line). A screen adds its own layers when it appears and
 * removes them when it goes, so moving between maps keeps the same map alive.
 */
export type MapHost = {
  /** The one map, or null until a canvas has mounted (and when the browser cannot run WebGL). */
  map: MlMap | null;
  /** True once the real basemap style has loaded; screens add their layers then. */
  ready: boolean;
  failed: boolean;
  baseMode: MapBaseMode;
  /** Goes up each time a look change has settled, so screens can put their layers back above the new imagery. */
  lookEpoch: number;
  setBaseMode: (mode: MapBaseMode) => void;
  threeD: boolean;
  setThreeD: (on: boolean) => void;
  /** Called by a screen's canvas slot: puts the map into `parent` and returns a function that takes it out. */
  mountCanvas: (parent: HTMLElement) => () => void;
  /** Which layer family the credit line should describe (Backcountry, Fishing, or the plain look). */
  setCredit: (basemap: BasemapId, extra?: string | null) => void;
  /**
   * Frames the map for a screen: a view from the link wins; otherwise the first screen shows the Northeast and
   * later screens keep wherever the map already is.
   */
  frameView: (view: MapView | null) => void;
};

const HostContext = createContext<MapHost | null>(null);

export function useMapHost(): MapHost {
  const host = useContext(HostContext);
  if (!host) throw new Error('useMapHost must be used inside MapHostProvider');
  return host;
}

function isBootPlaceholderStyle(map: MlMap): boolean {
  const layers = map.getStyle().layers ?? [];
  return layers.length <= 1 && layers.every((layer) => layer.type === 'background');
}

export function MapHostProvider({ children }: { children: ReactNode }) {
  const [map, setMap] = useState<MlMap | null>(null);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [baseMode, setBaseModeState] = useState<MapBaseMode>(() =>
    typeof window === 'undefined' ? 'topo' : loadMapBaseMode(),
  );
  const [threeD, setThreeDState] = useState(false);
  const [lookEpoch, setLookEpoch] = useState(0);

  const elementRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<MlMap | null>(null);
  const libertyRef = useRef<StyleSpecification | null>(null);
  const styledRef = useRef(false);
  const framedRef = useRef(false);
  const creditRef = useRef<BasemapId>('topo');
  const creditExtraRef = useRef<string | null>(null);
  const baseModeRef = useRef(baseMode);
  const threeDRef = useRef(threeD);
  const stopCollapseRef = useRef<() => void>(() => {});
  const decorShownRef = useRef<boolean | null>(null);
  const updateDecorRef = useRef<() => void>(() => {});

  const syncAttribution = useCallback(() => {
    const current = mapRef.current;
    const inner = current?.getContainer().querySelector('.maplibregl-ctrl-attrib-inner');
    if (!current || !inner) return;
    const line = mapCreditLine(creditRef.current, current.getCenter(), { terrain3d: threeDRef.current });
    inner.textContent = creditExtraRef.current ? `${line}. ${creditExtraRef.current}` : line;
  }, []);

  const runHybridOverlays = useCallback(() => {
    const current = mapRef.current;
    if (!current) return;
    if (baseModeRef.current === 'hybrid') {
      try {
        applyHybridTopoOverlays(current, terrainTileUrl(), libertyRef.current);
      } catch {
        /* imagery + hillshade still show */
      }
    }
    decorShownRef.current = null;
    updateDecorRef.current();
  }, []);

  const updateDecor = useCallback(() => {
    const current = mapRef.current;
    if (!current || !styledRef.current) return;
    const show = baseModeRef.current === 'hybrid' && current.getPitch() <= 22;
    if (decorShownRef.current === show) return;
    let touched = false;
    for (const layer of current.getStyle().layers ?? []) {
      const { id } = layer;
      if (
        id.startsWith('bannquet-contour')
        || id.startsWith('bannquet-hybrid-osm-')
        || id === 'bannquet-hybrid-trails'
        || id === 'bannquet-hybrid-catalog-peaks'
      ) {
        current.setLayoutProperty(id, 'visibility', show ? 'visible' : 'none');
        touched = true;
      }
    }
    if (touched) decorShownRef.current = show;
  }, []);
  useEffect(() => {
    updateDecorRef.current = updateDecor;
  }, [updateDecor]);

  const createMap = useCallback((element: HTMLDivElement): MlMap | null => {
    let created: MlMap;
    try {
      created = new MlMap({
        container: element,
        style: {
          version: 8,
          sources: {},
          layers: [{ id: 'background', type: 'background', paint: { 'background-color': MAP_LOADING_BACKGROUND } }],
        },
        center: HOME_CENTER,
        zoom: HOME_ZOOM,
        maxZoom: ESRI_WORLD_IMAGERY_MAX_ZOOM,
        maxPitch: 80,
        attributionControl: { compact: true },
        transformRequest: (url, resourceType) => usgsRasterTransformRequest(url, resourceType) ?? { url },
      });
    } catch {
      setFailed(true);
      return null;
    }
    created.setRenderWorldCopies(false);
    created.on('error', (event) => {
      const message = event.error?.message ?? String(event.error ?? '');
      if (/webgl|gpu|context/i.test(message)) setFailed(true);
    });
    created.on('style.load', () => {
      if (isBootPlaceholderStyle(created)) return;
      resetMapPinIconSprites(created);
      addOverlayMarkers(created);
      try {
        applyBasemapOnMap(created, baseModeRef.current);
      } catch {
        /* basemap layers optional until raster is added */
      }
      runHybridOverlays();
      created.once('idle', runHybridOverlays);
      if (threeDRef.current) applyMapTerrain(created, true, true, { sourceId: HOST_DEM, tiltPitch: TILT_PITCH });
      syncAttribution();
      void ensureMapPinIconSprites(created).then(() => {
        setLookEpoch((n) => n + 1);
      });
      setReady(true);
      stopCollapseRef.current();
      stopCollapseRef.current = scheduleCompactAttributionCollapse(created.getContainer());
    });
    created.on('moveend', syncAttribution);
    // The Hybrid decoration (contours, OSM trails, peaks) shows only in the Hybrid look, and not when steeply
    // tilted, where it costs more than it shows. Only touches the map when the answer changes.
    created.on('pitch', () => updateDecorRef.current());
    // Tilting by hand (right-click or Ctrl drag, two-finger tilt) is asking for 3D.
    created.on('pitch', (event) => {
      if (!event.originalEvent || threeDRef.current || created.getPitch() < GESTURE_TILT_DEGREES) return;
      threeDRef.current = true;
      setThreeDState(true);
    });
    // A detached or hidden canvas reports 0 x 0; resizing the map to that breaks label placement, so skip it.
    const resize = new ResizeObserver((entries) => {
      const box = entries[0]?.contentRect;
      if (box && (box.width < 1 || box.height < 1)) return;
      created.resize();
    });
    resize.observe(element);
    created.once('remove', () => resize.disconnect());
    void loadBasemapStyle(baseModeRef.current, terrainTileUrl()).then((loaded) => {
      if (mapRef.current !== created) return;
      libertyRef.current = loaded.openFreeMap;
      created.setStyle(loaded.style, { diff: false });
      styledRef.current = true;
    });
    return created;
  }, [runHybridOverlays, syncAttribution]);

  const mountCanvas = useCallback(
    (parent: HTMLElement) => {
      if (!elementRef.current) {
        const element = document.createElement('div');
        element.className = 'h-full w-full';
        elementRef.current = element;
      }
      const element = elementRef.current;
      parent.appendChild(element);
      if (!mapRef.current) {
        const created = createMap(element);
        mapRef.current = created;
        setMap(created);
      } else {
        mapRef.current.resize();
      }
      return () => {
        // The map stays alive; the next screen's canvas slot takes the element.
        if (element.parentElement === parent) parent.removeChild(element);
      };
    },
    [createMap],
  );

  // The host leaving (the person left every /map page) is the only time the map is destroyed.
  useEffect(
    () => () => {
      stopCollapseRef.current();
      mapRef.current?.remove();
      mapRef.current = null;
      elementRef.current = null;
      libertyRef.current = null;
      styledRef.current = false;
      framedRef.current = false;
      setMap(null);
      setReady(false);
    },
    [],
  );

  const setBaseMode = useCallback(
    (mode: MapBaseMode) => {
      baseModeRef.current = mode;
      setBaseModeState(mode);
      persistMapBaseMode(mode);
      const current = mapRef.current;
      if (!current || !styledRef.current) return;
      try {
        applyBasemapOnMap(current, mode);
      } catch {
        /* optional */
      }
      runHybridOverlays();
      current.once('idle', () => {
        if (mapRef.current !== current) return;
        try {
          applyBasemapOnMap(current, baseModeRef.current);
        } catch {
          /* optional */
        }
        runHybridOverlays();
        resetMapPinIconSprites(current);
        void ensureMapPinIconSprites(current).then(() => {
          setLookEpoch((n) => n + 1);
        });
      });
    },
    [runHybridOverlays],
  );

  const setThreeD = useCallback((on: boolean) => {
    threeDRef.current = on;
    setThreeDState(on);
  }, []);

  const firstThreeD = useRef(true);
  useEffect(() => {
    threeDRef.current = threeD;
    if (!map || !ready) return;
    if (firstThreeD.current) {
      firstThreeD.current = false;
      if (!threeD) return;
    }
    applyMapTerrain(map, threeD, true, { sourceId: HOST_DEM, tiltPitch: TILT_PITCH });
    syncAttribution();
  }, [map, ready, threeD, syncAttribution]);

  const setCredit = useCallback(
    (basemap: BasemapId, extra: string | null = null) => {
      creditRef.current = basemap;
      creditExtraRef.current = extra;
      syncAttribution();
    },
    [syncAttribution],
  );

  const frameView = useCallback((view: MapView | null) => {
    const current = mapRef.current;
    if (!current) return;
    if (view) {
      jumpToMapView(current, view);
    } else if (!framedRef.current) {
      fitNortheastHomeView(current, 0);
    }
    framedRef.current = true;
  }, []);

  const value = useMemo<MapHost>(
    () => ({ map, ready, failed, baseMode, lookEpoch, setBaseMode, threeD, setThreeD, mountCanvas, setCredit, frameView }),
    [map, ready, failed, baseMode, lookEpoch, setBaseMode, threeD, setThreeD, mountCanvas, setCredit, frameView],
  );

  return <HostContext.Provider value={value}>{children}</HostContext.Provider>;
}
