'use client';

import dynamic from 'next/dynamic';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { MapLayersButton, MapLayersPanelCard } from '@/components/map/MapLayersPanel';
import { MapOverlayLayout } from '@/components/map/MapOverlayLayout';
import { MapSheet } from '@/components/map/MapSheet';
import { MapThreeDButton, MapZoomControls } from '@/components/map/MapZoomControls';
import { useMapOverlayPanels } from '@/components/map/useMapOverlayPanels';
import type { SnapName } from '@/lib/sheet-snap';
import type { Map as MlMap } from 'maplibre-gl';
import { MapProfileHubSearch } from '@/components/map/MapProfileHubSearch';
import { WeatherBasemapNote } from '@/components/map/WeatherBasemapNote';
import { GROUP_MAP_BASEMAPS, type BasemapId } from '@/lib/maps/map';
import {
  isMapBaseMode,
  loadMapBaseMode,
  persistMapBaseMode,
  type MapBaseMode,
} from '@/lib/maps/map-base-mode';
import {
  buildWeatherLegendSections,
  WEATHER_MAP_LEGEND_ID,
  weatherHubSearchGroupAllowed,
} from '@/lib/maps/weather-map-legend';
import { loadMapLegendCheckedIds, saveMapLegendCheckedIds } from '@/lib/maps/map-legend';
import { WEATHER_MAP_SEARCH_GROUPS, type MapHubSearchItem } from '@/lib/maps/map-hub-search';
import { mapViewFromSearchParams, type MapView } from '@/lib/maps/map-view';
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
import type { WeatherMapLazyResult } from '@/lib/mountain-weather/weather-map-lazy';
import { useMediaQuery } from '@/lib/use-media-query';
import { WeatherMapLegend } from './WeatherMapLegend';

const WeatherMapCanvas = dynamic(
  () => import('./WeatherMapCanvas').then((mod) => mod.WeatherMapCanvas),
  { ssr: false, loading: () => <div className="h-full w-full animate-pulse bg-surface-gray" aria-busy="true" /> },
);

import type { WeatherMapInventoryRow } from '@/lib/maps/objects/weather-map-inventory';

export function WeatherMapExplorer({
  staticObjects,
  unmappedRows: _unmappedRows,
  initialView = null,
}: {
  staticObjects: MapObject[];
  unmappedRows: WeatherMapInventoryRow[];
  initialView?: MapView | null;
}) {
  const isDesktop = useMediaQuery('(min-width: 768px)', true);
  const [basemap, setBasemap] = useState<MapBaseMode>(() =>
    typeof window === 'undefined' ? 'topo' : loadMapBaseMode(),
  );
  const [snap, setSnap] = useState<SnapName>('peek');
  const [sheetHeight, setSheetHeight] = useState(0);
  const lowerSheet = useCallback(() => setSnap('peek'), []);
  const { layersOpen, legendOpen, setLayersOpen, setLegendOpen } = useMapOverlayPanels({
    mapId: WEATHER_MAP_LEGEND_ID,
    phone: !isDesktop,
    sheetSnap: snap,
    onRequestPeek: lowerSheet,
  });
  const [zoomMap, setZoomMap] = useState<MlMap | null>(null);
  const [threeD, setThreeD] = useState(false);
  const [controls, setControls] = useState(defaultWeatherControls);
  const [radarLoop, setRadarLoop] = useState(true);
  const [legendHydrated, setLegendHydrated] = useState(false);
  const [dynamicObjects, setDynamicObjects] = useState<MapObject[]>([]);
  const [geoLayers, setGeoLayers] = useState<Partial<Record<MapLegendGroupId, GeoJSON.FeatureCollection>>>({});
  const [loadingLayers, setLoadingLayers] = useState<Set<MapLegendGroupId>>(new Set());
  const [layerErrors, setLayerErrors] = useState<Map<MapLegendGroupId, string>>(new Map());
  const [mapFailed, setMapFailed] = useState(false);
  const [focus, setFocus] = useState<{ key: string; seq: number } | null>(null);
  // Prefer the view the server passed from the URL. A one-time window read is
  // stale when this map was prefetched or already mounted without params.
  const mapViewQuery = useMemo(() => {
    if (initialView) return initialView;
    if (typeof window === 'undefined') return null;
    try {
      return mapViewFromSearchParams(new URL(window.location.href).searchParams);
    } catch {
      return null;
    }
  }, [initialView]);
  const loadedLazy = useRef<Set<MapLegendGroupId>>(new Set());

  const allObjects = useMemo(() => [...staticObjects, ...dynamicObjects], [staticObjects, dynamicObjects]);

  // The three controls (points, one shaded area, one background picture) become the per-layer ids the canvas,
  // the lazy loader and the search filter already use.
  const enabled = useMemo(() => weatherEnabledFromControls(controls), [controls]);

  const legendSections = useMemo(
    () => buildWeatherLegendSections(allObjects, controls, loadingLayers),
    [allObjects, controls, loadingLayers],
  );

  // Saved choices are the flat id list this map has always kept in `bannquet:map-legend:weather`, so lists saved
  // before the three controls (several areas on, station types) are read as they are and moved to one area and
  // one picture. Nothing saved means the defaults.
  useEffect(() => {
    const defaults = weatherCheckedIdsFromControls(defaultWeatherControls());
    const saved = loadMapLegendCheckedIds(WEATHER_MAP_LEGEND_ID, defaults);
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
    if (!isMapBaseMode(next)) return;
    setBasemap(next);
    persistMapBaseMode(next);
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
  }, [enabled, ensureLazy]);

  const onTogglePoint = (id: string) => setControls((current) => toggleWeatherPoint(current, id as WeatherPointId));
  const onToggleStationType = (id: string) =>
    setControls((current) => toggleWeatherStationType(current, id as WeatherStationTypeId));
  const onPickArea = (id: string | null) => setControls((current) => setWeatherArea(current, id as WeatherAreaId | null));
  const onPickBackground = (id: string | null) =>
    setControls((current) => setWeatherBackground(current, id as WeatherBackgroundId | null));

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
      onPicked={isDesktop ? undefined : lowerSheet}
    />
  );

  // Only the layers that are on need a warning; an old failure for a layer that was switched off is not news.
  const loadErrors = [...layerErrors.entries()].filter(([id]) => enabled.has(id)).map(([id, msg]) => `${id}: ${msg}`);

  const mapNode = mapFailed ? (
    <div className="flex h-full items-center justify-center p-6 text-center text-meta text-ink-2">
      Map unavailable in this browser.
    </div>
  ) : (
    <WeatherMapCanvas
      key={basemap}
      objects={allObjects}
      enabled={enabled}
      geoLayers={geoLayers}
      basemap={basemap}
      focus={focus}
      initialView={mapViewQuery}
      threeD={threeD}
      background={controls.background}
      loop={radarLoop}
      onMapError={() => setMapFailed(true)}
      onMap={setZoomMap}
    />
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
                <MapZoomControls map={zoomMap} />
                <MapLayersButton open={layersOpen} onOpenChange={setLayersOpen} />
                <MapThreeDButton on={threeD} onToggle={() => setThreeD((current) => !current)} />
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
              <WeatherMapLegend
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
