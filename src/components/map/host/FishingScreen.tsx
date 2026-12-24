'use client';

import { zoomNoticeText } from '@/lib/maps/map-zoom';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  FISHING_MAP_LEGEND_GROUP_SPECS,
  FISHING_MAP_LEGEND_ID,
  buildFishingMapLegendRows,
  defaultFishingMapLegendRows,
  fishingHubSearchGroupAllowed,
  fishingLegendEnabledFromCheckedRowIds,
} from '@/lib/maps/fishing-map-legend';
import {
  defaultFishingLegendEnabled,
  toggleFishingLegend,
} from '@/lib/maps/layers/fishing-legend-controls';
import {
  FISHING_LINE_MIN_ZOOM,
  FISHING_POINT_MIN_ZOOM,
  syncFishingMapLayer,
  tryOpenFishingPutInPopup,
} from '@/lib/maps/layers/fishing';
import type { FishingMapPlace } from '@/lib/fishing/map-places';
import type { CommunityPutIn } from '@/lib/fishing/community-put-ins';
import type { ParkingArea } from '@/lib/fishing/pfr';
import { GROUP_MAP_BASEMAPS, type BasemapId } from '@/lib/maps/map';
import { isMapBaseMode, type MapBaseMode } from '@/lib/maps/map-base-mode';
import { FISHING_MAP_SEARCH_GROUPS, type MapHubSearchItem } from '@/lib/maps/map-hub-search';
import { resolveMapLegendCheckedIds, saveMapLegendCheckedIds } from '@/lib/maps/map-legend';
import { trackMapLayerToggle } from '@/lib/maps/track-map-layer-toggle';
import type { MapView } from '@/lib/maps/map-view';
import type { MapLegendGroupId } from '@/lib/maps/objects/types';
import { MAP_OVERLAY_AUTO_HIDE_MS, MAP_OVERLAY_FADE_MS } from '@/lib/maps/overlay-layout';
import { FishingBasemapNote } from '../FishingBasemapNote';
import { MapLayersButton, MapLayersPanelCard } from '../MapLayersPanel';
import { RegistryMapLegend } from '../RegistryMapLegend';
import { useSyncMapLayersUrl } from '../useMapLegendLayersUrl';
import { legendValidIdsForMap, readMapLayersOverride } from '@/lib/maps/map-layers-url';
import { MapNotice, MapOverlayLayout } from '../MapOverlayLayout';
import { MapProfileHubSearch } from '../MapProfileHubSearch';
import { MapSheet } from '../MapSheet';
import { MapThreeDButton, MapZoomControls } from '../MapZoomControls';
import { useMapChrome } from '../useMapChrome';
import { HostedMap } from './HostedMap';
import { useMapHost } from './MapHostProvider';

/**
 * The Fishing map as a screen on the shared host: access sites, stocked waters and regulation lines drawn on the
 * host's one map. It adds its layers when it appears and removes them when it goes.
 */
export function FishingScreen({
  initialView = null,
  initialBasemap = null,
}: {
  initialView?: MapView | null;
  /** A look asked for in the link (`?basemap=`); it replaces the saved one. */
  initialBasemap?: MapBaseMode | null;
}) {
  const host = useMapHost();
  const { map, ready, failed, baseMode, lookEpoch, setBaseMode, threeD, setThreeD, setCredit, frameView } = host;
  const {
    isDesktop, snap, setSnap, layersOpen, legendOpen, setLayersOpen, setLegendOpen, mapViewQuery,
  } = useMapChrome({ mapId: FISHING_MAP_LEGEND_ID, initialView });
  const phone = !isDesktop;

  const [enabled, setEnabled] = useState<Set<MapLegendGroupId>>(() => defaultFishingLegendEnabled());
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [storageReady, setStorageReady] = useState(false);
  const [panelHeight, setPanelHeight] = useState(0);
  const [zoom, setZoom] = useState(6.5);
  const [hint, setHint] = useState<'touch' | 'mouse' | null>(null);
  const hintTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [places, setPlaces] = useState<FishingMapPlace[]>([]);
  const [parking, setParking] = useState<ParkingArea[]>([]);
  const [putIns, setPutIns] = useState<CommunityPutIn[]>([]);

  // The map opens at once; the access-site pins arrive when ready and are put in the sources as they do.
  useEffect(() => {
    let cancelled = false;
    void fetch('/api/map/community?profile=fishing', { credentials: 'same-origin' })
      .then((response) => (response.ok ? (response.json() as Promise<{
        fishingPlaces: FishingMapPlace[];
        fishingParking: ParkingArea[];
        fishingPutIns: CommunityPutIn[];
      }>) : null))
      .then((data) => {
        if (cancelled || !data) return;
        setPlaces(data.fishingPlaces ?? []);
        setParking(data.fishingParking ?? []);
        setPutIns(data.fishingPutIns ?? []);
      })
      .catch(() => {
        /* the map still works without the pins */
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const rows = useMemo(() => buildFishingMapLegendRows(counts, enabled), [counts, enabled]);

  const urlEnabledIds = useMemo(
    () => new Set(rows.filter((row) => row.checked).map((row) => row.id)),
    [rows],
  );

  useSyncMapLayersUrl({
    mapId: FISHING_MAP_LEGEND_ID,
    enabledIds: urlEnabledIds,
    ready: storageReady,
  });

  // What this map saved for its legend.
  useEffect(() => {
    const defaults = defaultFishingMapLegendRows();
    const validIds = legendValidIdsForMap(FISHING_MAP_LEGEND_ID);
    const urlOverride =
      typeof window !== 'undefined'
        ? readMapLayersOverride(new URLSearchParams(window.location.search), validIds)
        : null;
    const checked = urlOverride ?? resolveMapLegendCheckedIds(FISHING_MAP_LEGEND_ID, defaults);
    const sameAsDefault =
      checked.size === defaults.filter((row) => row.checked).length
      && defaults.filter((row) => row.checked).every((row) => checked.has(row.id));
    const restored = sameAsDefault
      ? defaultFishingLegendEnabled()
      : fishingLegendEnabledFromCheckedRowIds(defaults, checked);
    queueMicrotask(() => {
      setEnabled(restored);
      setStorageReady(true);
    });
  }, []);

  useEffect(() => {
    if (!storageReady) return;
    saveMapLegendCheckedIds(
      FISHING_MAP_LEGEND_ID,
      rows.filter((row) => row.checked).map((row) => row.id),
    );
  }, [rows, storageReady]);

  useEffect(() => {
    if (initialBasemap) setBaseMode(initialBasemap);
  }, [initialBasemap, setBaseMode]);

  // Frame the view and describe this map's credit line as soon as the host's map exists.
  useEffect(() => {
    if (!map) return;
    setCredit('fishing');
    frameView(mapViewQuery);
  }, [map, mapViewQuery, setCredit, frameView]);

  // The map's own layers: added when the basemap is ready, redrawn when a row is switched, removed on leaving.
  useEffect(() => {
    if (!map || !ready) return;
    syncFishingMapLayer(map, true, {
      origin: window.location.origin,
      places,
      parking,
      putIns,
      legendEnabled: enabled,
      onLegendCounts: setCounts,
    });
  }, [map, ready, enabled, lookEpoch, places, parking, putIns]);
  useEffect(() => {
    if (!map) return;
    return () => syncFishingMapLayer(map, false, { origin: window.location.origin, places: [] });
  }, [map]);

  useEffect(() => {
    if (!map || !ready) return;
    const params = new URLSearchParams(window.location.search);
    const pin = params.get('pin');
    if (!pin) return;
    const timer = window.setTimeout(() => {
      void tryOpenFishingPutInPopup(map, pin).then((opened) => {
        if (!opened) return;
        params.delete('pin');
        const query = params.toString();
        window.history.replaceState(window.history.state, '', `${window.location.pathname}${query ? `?${query}` : ''}`);
      });
    }, 400);
    return () => window.clearTimeout(timer);
  }, [map, ready, putIns, counts]);

  // Zoom drives the "zoom in" notices.
  useEffect(() => {
    if (!map) return;
    const onZoom = () => setZoom(map.getZoom());
    onZoom();
    map.on('moveend', onZoom);
    return () => {
      map.off('moveend', onZoom);
    };
  }, [map]);

  useEffect(() => () => {
    if (hintTimer.current) clearTimeout(hintTimer.current);
  }, []);

  const changeThreeD = (next: boolean) => {
    setThreeD(next);
    setLayersOpen(false);
    if (hintTimer.current) clearTimeout(hintTimer.current);
    if (!next) {
      setHint(null);
      return;
    }
    setHint(window.matchMedia('(pointer: coarse)').matches ? 'touch' : 'mouse');
    hintTimer.current = setTimeout(() => setHint(null), MAP_OVERLAY_AUTO_HIDE_MS + MAP_OVERLAY_FADE_MS);
  };

  const lowerSheet = useCallback(() => setSnap('peek'), [setSnap]);

  const flyToHubItem = useCallback((item: MapHubSearchItem) => {
    if (!item.mapHref || !map) return;
    try {
      const url = new URL(item.mapHref, window.location.origin);
      const lat = Number(url.searchParams.get('lat'));
      const lng = Number(url.searchParams.get('lng'));
      const zoomParam = Number(url.searchParams.get('zoom') ?? 12);
      if (!Number.isFinite(lat) || !Number.isFinite(lng)) return;
      map.flyTo({ center: [lng, lat], zoom: Number.isFinite(zoomParam) ? zoomParam : 12, essential: true });
      window.history.replaceState(window.history.state, '', `${url.pathname}${url.search}`);
    } catch {
      /* invalid href */
    }
  }, [map]);

  const searchFilter = useCallback(
    (item: MapHubSearchItem) => {
      if (item.group !== 'freshwater' && item.group !== 'saltwater') return false;
      return fishingHubSearchGroupAllowed(enabled, item.group);
    },
    [enabled],
  );

  const search = (
    <MapProfileHubSearch
      slice="fishing"
      groups={FISHING_MAP_SEARCH_GROUPS}
      filterItem={searchFilter}
      placeholder="Search lakes, rivers, coastal waters…"
      label="Search fishing waters"
      emptyStateHint="Search fishing waters and access by name."
      onFlyTo={flyToHubItem}
      onPicked={phone ? lowerSheet : undefined}
    />
  );

  const zoomText = zoomNoticeText(zoom, (level) => `Zoom in to level ${level}+ to load regulation lines and stocked waters.`);

  const notices = failed ? null : (
    <>
      {zoomText && ready ? <MapNotice autoHide>{zoomText}</MapNotice> : null}
      {hint ? (
        <MapNotice tone="dark" autoHide>
          {hint === 'touch'
            ? 'Drag with two fingers up or down to tilt, twist to rotate, pinch to zoom.'
            : 'Right-click and drag (or Ctrl + drag) to tilt and rotate. Scroll to zoom.'}
        </MapNotice>
      ) : null}
    </>
  );

  const controls = failed ? null : (
    <>
      <MapZoomControls map={map} />
      <MapThreeDButton on={threeD} onToggle={() => changeThreeD(!threeD)} />
      <MapLayersButton open={layersOpen} onOpenChange={setLayersOpen} />
    </>
  );

  const layersPanel = !failed && layersOpen ? (
    <MapLayersPanelCard
      onOpenChange={setLayersOpen}
      basemap={baseMode}
      onBasemapChange={(next: BasemapId) => {
        if (isMapBaseMode(next)) setBaseMode(next);
      }}
      basemapOptions={GROUP_MAP_BASEMAPS}
      sections={[]}
      onLegendToggle={() => {}}
    />
  ) : null;

  const legend = failed || rows.length === 0 ? null : (
    <RegistryMapLegend
      variant="checkbox"
      mapId={FISHING_MAP_LEGEND_ID}
      rows={rows}
      groups={FISHING_MAP_LEGEND_GROUP_SPECS}
      title="Legend"
      ariaLabel="Fishing map legend"
      notes={<FishingBasemapNote />}
      open={legendOpen}
      onOpenChange={setLegendOpen}
      onToggle={(id) => {
        setEnabled((current) => {
          const next = toggleFishingLegend(current, id as MapLegendGroupId);
          trackMapLayerToggle(FISHING_MAP_LEGEND_ID, id, next.has(id));
          return next;
        });
      }}
    />
  );

  return (
    <div className="hub relative flex h-full w-full overflow-hidden overscroll-none bg-surface-gray" data-strip="false">
      {isDesktop ? (
        <aside
          aria-label="Fishing map search"
          className="map-sidebar flex h-full shrink-0 flex-col overflow-hidden border-r border-hairline bg-surface px-2 py-3"
        >
          {search}
        </aside>
      ) : null}
      <div className="min-h-0 min-w-0 flex-1">
        <MapOverlayLayout
          phone={phone}
          map={<HostedMap />}
          notices={notices}
          controls={controls}
          layersPanel={layersPanel}
          legend={legend}
          sheet={
            <MapSheet snap={snap} onSnapChange={setSnap} onHeightChange={setPanelHeight} header={null}>
              <div className="flex h-full min-h-0 flex-col px-2 pb-2 pt-1">{search}</div>
            </MapSheet>
          }
          sheetHeight={panelHeight}
          sheetSnap={snap}
        />
      </div>
    </div>
  );
}
