'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { HostedMap } from '@/components/map/host/HostedMap';
import { useMapHost } from '@/components/map/host/MapHostProvider';
import { MapLayersButton, MapLayersPanelCard } from '@/components/map/MapLayersPanel';
import { MapOverlayLayout } from '@/components/map/MapOverlayLayout';
import { MapSheet } from '@/components/map/MapSheet';
import { MapThreeDButton, MapZoomControls } from '@/components/map/MapZoomControls';
import { useMapChrome } from '@/components/map/useMapChrome';
import { MapProfileHubSearch } from '@/components/map/MapProfileHubSearch';
import { WeatherBasemapNote } from '@/components/map/WeatherBasemapNote';
import { GROUP_MAP_BASEMAPS, type BasemapId } from '@/lib/maps/map';
import {
  mountWeatherBackground,
  mountWeatherLayers,
  playWeatherRadarLoop,
  setWeatherData,
} from '@/lib/maps/layers/weather-map-layers';
import { weatherRasterTiles } from '@/lib/maps/weather-raster-tiles';
import { isMapBaseMode } from '@/lib/maps/map-base-mode';
import {
  buildWeatherLegendSections,
  WEATHER_MAP_LEGEND_ID,
  weatherHubSearchGroupAllowed,
} from '@/lib/maps/weather-map-legend';
import { loadMapLegendCheckedIds, saveMapLegendCheckedIds } from '@/lib/maps/map-legend';
import { trackMapLayerToggle } from '@/lib/maps/track-map-layer-toggle';
import { WEATHER_MAP_SEARCH_GROUPS, type MapHubSearchItem } from '@/lib/maps/map-hub-search';
import type { MapView } from '@/lib/maps/map-view';
import { weatherLegendLayerIsLazy } from '@/lib/maps/objects/weather-legend';
import {
  defaultWeatherControls,
  setWeatherArea,
  setWeatherBackground,
  toggleWeatherPoint,
  toggleWeatherStationType,
  weatherCheckedIdsFromControls,
  weatherControlsFromSavedIds,
  weatherEnabledFromControls,
  type WeatherAreaId,
  type WeatherBackgroundId,
  type WeatherPointId,
  type WeatherStationTypeId,
} from '@/lib/maps/objects/weather-controls';
import type { MapLegendGroupId } from '@/lib/maps/objects/types';
import type { MapObject } from '@/lib/maps/objects/types';
import { pointFromGeometry } from '@/lib/maps/objects/location';
import type { WeatherMapLazyResult } from '@/lib/mountain-weather/weather-map-lazy';
import { prepareWeatherMapDisplayObjects } from '@/lib/maps/objects/weather-display-objects';
import { RegistryMapLegend } from '@/components/map/RegistryMapLegend';
import { useSyncMapLayersUrl } from '@/components/map/useMapLegendLayersUrl';
import { legendValidIdsForMap, readMapLayersOverride } from '@/lib/maps/map-layers-url';

import type { WeatherMapInventoryRow } from '@/lib/maps/objects/weather-map-inventory';

/**
 * The weather map as a screen on the shared host. It adds its layers when it appears and removes them when it
 * goes.
 */
export function WeatherScreen({
  staticObjects,
  unmappedRows: _unmappedRows,
  initialView = null,
}: {
  staticObjects: MapObject[];
  unmappedRows: WeatherMapInventoryRow[];
  initialView?: MapView | null;
}) {
  const host = useMapHost();
  const { map, ready, failed: mapFailed, baseMode: basemap, lookEpoch, setBaseMode, threeD, setThreeD, setCredit, frameView } = host;
  const {
    isDesktop, snap, setSnap, layersOpen, legendOpen, setLayersOpen, setLegendOpen, mapViewQuery,
  } = useMapChrome({ mapId: WEATHER_MAP_LEGEND_ID, initialView });
  const [sheetHeight, setSheetHeight] = useState(0);
  const [controls, setControls] = useState(defaultWeatherControls);
  const [radarLoop, setRadarLoop] = useState(true);
  const [legendHydrated, setLegendHydrated] = useState(false);
  const [dynamicObjects, setDynamicObjects] = useState<MapObject[]>([]);
  const [geoLayers, setGeoLayers] = useState<Partial<Record<MapLegendGroupId, GeoJSON.FeatureCollection>>>({});
  const [loadingLayers, setLoadingLayers] = useState<Set<MapLegendGroupId>>(new Set());
  const [layerErrors, setLayerErrors] = useState<Map<MapLegendGroupId, string>>(new Map());
  const [focus, setFocus] = useState<{ key: string; seq: number } | null>(null);
  const loadedLazy = useRef<Set<MapLegendGroupId>>(new Set());

  const allObjectsRaw = useMemo(() => [...staticObjects, ...dynamicObjects], [staticObjects, dynamicObjects]);

  // The three controls (points, one shaded area, one background picture) become the per-layer ids the canvas,
  // the lazy loader and the search filter already use.
  const enabled = useMemo(() => weatherEnabledFromControls(controls), [controls]);
  const allObjects = useMemo(
    () => prepareWeatherMapDisplayObjects(allObjectsRaw, enabled),
    [allObjectsRaw, enabled],
  );

  const legendSections = useMemo(
    () => buildWeatherLegendSections(allObjects, controls, loadingLayers),
    [allObjects, controls, loadingLayers],
  );

  const urlEnabledIds = useMemo(
    () => new Set(weatherCheckedIdsFromControls(controls)),
    [controls],
  );

  useSyncMapLayersUrl({
    mapId: WEATHER_MAP_LEGEND_ID,
    enabledIds: urlEnabledIds,
    ready: legendHydrated,
  });

  // Saved choices are the flat id list this map has always kept in `bannquet:map-legend:weather`, so lists saved
  // before the three controls (several areas on, station types) are read as they are and moved to one area and
  // one picture. Nothing saved means the defaults.
  useEffect(() => {
    const defaults = weatherCheckedIdsFromControls(defaultWeatherControls());
    const validIds = legendValidIdsForMap(WEATHER_MAP_LEGEND_ID);
    const urlOverride =
      typeof window !== 'undefined'
        ? readMapLayersOverride(new URLSearchParams(window.location.search), validIds)
        : null;
    const saved = urlOverride ?? loadMapLegendCheckedIds(WEATHER_MAP_LEGEND_ID, defaults);
    queueMicrotask(() => {
      setControls(weatherControlsFromSavedIds(saved));
      setLegendHydrated(true);
    });
  }, []);

  useEffect(() => {
    if (!legendHydrated) return;
    saveMapLegendCheckedIds(WEATHER_MAP_LEGEND_ID, weatherCheckedIdsFromControls(controls));
  }, [legendHydrated, controls]);

  const setBasemapPersist = (next: BasemapId) => {
    if (isMapBaseMode(next)) setBaseMode(next);
  };

  const ensureLazy = useCallback((layerId: MapLegendGroupId) => {
    if (!weatherLegendLayerIsLazy(layerId)) return;
    if (loadedLazy.current.has(layerId)) return;
    setLoadingLayers((prev) => new Set(prev).add(layerId));
    void fetch(`/api/weather/map/layer?layer=${encodeURIComponent(layerId)}`, { credentials: 'same-origin' })
      .then((response) => (response.ok ? (response.json() as Promise<WeatherMapLazyResult>) : Promise.reject(new Error(String(response.status)))))
      .then((result) => {
        loadedLazy.current.add(layerId);
        if ('error' in result && result.error) {
          setLayerErrors((prev) => new Map(prev).set(layerId, result.error!));
          return;
        }
        if ('geojson' in result && result.geojson) {
          setGeoLayers((prev) => ({ ...prev, [layerId]: result.geojson! }));
        }
        if ('objects' in result && result.objects?.length) {
          setDynamicObjects((prev) => [
            ...prev.filter((o) => !result.objects!.some((n) => n.id === o.id && n.type === o.type)),
            ...result.objects!,
          ]);
        }
      })
      .catch((err: Error) => {
        setLayerErrors((prev) => new Map(prev).set(layerId, err.message || 'Load failed'));
      })
      .finally(() => {
        setLoadingLayers((prev) => {
          const next = new Set(prev);
          next.delete(layerId);
          return next;
        });
      });
  }, []);

  useEffect(() => {
    for (const id of enabled) ensureLazy(id);
    if (enabled.has('stations')) ensureLazy('observations');
  }, [enabled, ensureLazy]);

  const onTogglePoint = (id: string) =>
    setControls((current) => {
      const next = toggleWeatherPoint(current, id as WeatherPointId);
      trackMapLayerToggle(WEATHER_MAP_LEGEND_ID, id, next.points.has(id as WeatherPointId));
      return next;
    });
  const onToggleStationType = (id: string) =>
    setControls((current) => {
      const next = toggleWeatherStationType(current, id as WeatherStationTypeId);
      trackMapLayerToggle(WEATHER_MAP_LEGEND_ID, id, next.stationTypes.has(id as WeatherStationTypeId));
      return next;
    });
  const onPickArea = (id: string | null) =>
    setControls((current) => {
      const next = setWeatherArea(current, id as WeatherAreaId | null);
      if (id) trackMapLayerToggle(WEATHER_MAP_LEGEND_ID, id, next.area === id);
      return next;
    });
  const onPickBackground = (id: string | null) =>
    setControls((current) => {
      const next = setWeatherBackground(current, id as WeatherBackgroundId | null);
      if (id) trackMapLayerToggle(WEATHER_MAP_LEGEND_ID, id, next.background === id);
      return next;
    });

  const weatherSearchFilter = useCallback(
    (item: MapHubSearchItem) => {
      if (item.group === 'weather_place') return weatherHubSearchGroupAllowed(enabled, 'weather_place');
      if (item.group === 'weather_station') return weatherHubSearchGroupAllowed(enabled, 'weather_station');
      if (item.group === 'weather_webcam') return weatherHubSearchGroupAllowed(enabled, 'weather_webcam');
      return false;
    },
    [enabled],
  );

  const onFlyToHubItem = useCallback((item: MapHubSearchItem) => {
    const key =
      item.group === 'weather_place' ? `weather-place:${item.id}`
      : item.group === 'weather_station' ? `weather-station:${item.id}`
      : item.group === 'weather_webcam' ? `weather-webcam:${item.id}`
      : null;
    if (key) setFocus((prev) => ({ key, seq: (prev?.seq ?? 0) + 1 }));
  }, []);

  const searchAside = (
    <MapProfileHubSearch
      slice="weather"
      groups={WEATHER_MAP_SEARCH_GROUPS}
      filterItem={weatherSearchFilter}
      placeholder="Search places, stations, webcams…"
      label="Search the weather map"
      emptyStateHint="Search mountain places, stations, and webcams on this map."
      onFlyTo={onFlyToHubItem}
      onPicked={isDesktop ? undefined : () => setSnap('peek')}
    />
  );

  // Only the layers that are on need a warning; an old failure for a layer that was switched off is not news.
  const loadErrors = [...layerErrors.entries()].filter(([id]) => enabled.has(id)).map(([id, msg]) => `${id}: ${msg}`);

  const backgroundCredit = weatherRasterTiles(controls.background)?.attribution ?? null;

  // Frame the view as soon as the host's map exists (no pan limit: the map goes wherever you take it).
  useEffect(() => {
    if (!map) return;
    frameView(mapViewQuery);
  }, [map, mapViewQuery, frameView]);
  useEffect(() => {
    setCredit(basemap, backgroundCredit);
  }, [map, basemap, backgroundCredit, setCredit]);

  // The map's own layers: added when the basemap is ready (and again after a look change), removed on leaving.
  // (Effects run in the order written, so the layers exist before the data effects below fill them.)
  useEffect(() => {
    if (!map || !ready) return;
    return mountWeatherLayers(map);
  }, [map, ready, lookEpoch]);
  useEffect(() => {
    if (map && ready) setWeatherData(map, allObjects, enabled, geoLayers);
  }, [map, ready, lookEpoch, allObjects, enabled, geoLayers]);
  useEffect(() => {
    if (!map || !ready) return;
    return mountWeatherBackground(map, controls.background);
  }, [map, ready, lookEpoch, controls.background]);
  useEffect(() => {
    if (!map || !ready) return;
    return playWeatherRadarLoop(map, controls.background, radarLoop);
  }, [map, ready, lookEpoch, controls.background, radarLoop]);
  useEffect(() => {
    if (!focus || !map || !ready) return;
    const object = allObjects.find((o) => `${o.type}:${o.id}` === focus.key);
    const point = object ? pointFromGeometry(object.geometry) : null;
    if (!point) return;
    map.easeTo({ center: [point.lng, point.lat], zoom: Math.max(map.getZoom(), 10) });
    // Fly on a new request or when the map becomes ready; not when the objects merely grow.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focus, map, ready]);

  const mapNode = mapFailed ? (
    <div className="flex h-full items-center justify-center p-6 text-center text-meta text-ink-2">
      Map unavailable in this browser.
    </div>
  ) : (
    <HostedMap />
  );

  return (
    <div className="hub relative flex h-full w-full overflow-hidden overscroll-none bg-surface-gray">
      {isDesktop ? (
        <aside aria-label="Weather map search" className="map-sidebar flex h-full shrink-0 flex-col overflow-hidden border-r border-hairline bg-surface px-2 py-3">
          {searchAside}
        </aside>
      ) : null}

      <div className="min-h-0 min-w-0 flex-1">
        <MapOverlayLayout
          phone={!isDesktop}
          map={mapNode}
          controls={
            mapFailed ? null : (
              <>
                <MapZoomControls map={map} />
                <MapThreeDButton on={threeD} onToggle={() => setThreeD(!threeD)} />
                <MapLayersButton open={layersOpen} onOpenChange={setLayersOpen} />
              </>
            )
          }
          layersPanel={
            !mapFailed && layersOpen ? (
              <MapLayersPanelCard
                onOpenChange={setLayersOpen}
                basemap={basemap}
                onBasemapChange={setBasemapPersist}
                basemapOptions={GROUP_MAP_BASEMAPS}
                sections={[]}
                onLegendToggle={() => {}}
                loadingIds={loadingLayers}
              />
            ) : null
          }
          legend={
            !mapFailed ? (
              <RegistryMapLegend
                variant="weather"
                mapId="weather"
                sections={legendSections}
                onTogglePoint={onTogglePoint}
                onToggleStationType={onToggleStationType}
                onPickArea={onPickArea}
                onPickBackground={onPickBackground}
                radarLoop={radarLoop}
                onToggleRadarLoop={() => setRadarLoop((on) => !on)}
                notes={<WeatherBasemapNote />}
                errors={loadErrors}
                open={legendOpen}
                onOpenChange={setLegendOpen}
              />
            ) : null
          }
          sheet={
            <MapSheet snap={snap} onSnapChange={setSnap} onHeightChange={setSheetHeight} header={null}>
              <div className="flex h-full min-h-0 flex-col px-2 pb-2 pt-1">{searchAside}</div>
            </MapSheet>
          }
          sheetHeight={sheetHeight}
          sheetSnap={snap}
        />
      </div>
    </div>
  );
}
