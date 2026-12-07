'use client';

import dynamic from 'next/dynamic';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { MapLegend } from '@/components/map/MapLegend';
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
  buildWeatherMapLegendRowsFromObjects,
  defaultWeatherMapLegendRows,
  WEATHER_MAP_LEGEND_GROUP_SPECS,
  WEATHER_MAP_LEGEND_ID,
  weatherHubSearchGroupAllowed,
  weatherLegendEnabledFromCheckedRowIds,
} from '@/lib/maps/weather-map-legend';
import {
  resolveMapLegendCheckedIds,
  saveMapLegendCheckedIds,
} from '@/lib/maps/map-legend';
import { WEATHER_MAP_SEARCH_GROUPS, type MapHubSearchItem } from '@/lib/maps/map-hub-search';
import { mapViewFromSearchParams, type MapView } from '@/lib/maps/map-view';
import {
  defaultWeatherLegendEnabled,
  toggleWeatherLegendEnabled,
  weatherLegendLayerIsLazy,
} from '@/lib/maps/objects/weather-legend';
import type { MapLegendGroupId } from '@/lib/maps/objects/types';
import type { MapObject } from '@/lib/maps/objects/types';
import type { WeatherMapLazyResult } from '@/lib/mountain-weather/weather-map-lazy';
import { useMediaQuery } from '@/lib/use-media-query';
import { WeatherMapRadarControls } from './WeatherMapRadarControls';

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
  const [enabled, setEnabled] = useState<Set<MapLegendGroupId>>(() => defaultWeatherLegendEnabled(staticObjects));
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

  const legendRows = useMemo(
    () => buildWeatherMapLegendRowsFromObjects(allObjects, enabled, loadingLayers),
    [allObjects, enabled, loadingLayers],
  );

  useEffect(() => {
    const defaults = defaultWeatherMapLegendRows(staticObjects);
    const checked = resolveMapLegendCheckedIds(WEATHER_MAP_LEGEND_ID, defaults);
    const defaultEnabled = defaultWeatherLegendEnabled(staticObjects);
    const sameAsDefault =
      checked.size === defaults.filter((row) => row.checked).length
      && defaults.filter((row) => row.checked).every((row) => checked.has(row.id));
    const nextEnabled = sameAsDefault
      ? defaultEnabled
      : weatherLegendEnabledFromCheckedRowIds(defaults, checked);
    queueMicrotask(() => {
      setEnabled(nextEnabled);
      setLegendHydrated(true);
    });
  }, [staticObjects]);

  useEffect(() => {
    if (!legendHydrated) return;
    saveMapLegendCheckedIds(
      WEATHER_MAP_LEGEND_ID,
      legendRows.filter((row) => row.checked).map((row) => row.id),
    );
  }, [legendHydrated, legendRows]);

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

  const onLegendToggle = (id: string) => {
    const layerId = id as MapLegendGroupId;
    setEnabled((current) => toggleWeatherLegendEnabled(current, layerId));
    if (!enabled.has(layerId)) ensureLazy(layerId);
  };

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

  const loadErrors = layerErrors.size > 0 ? (
    <p className="px-2 pb-1 text-caption text-ink-2">
      {[...layerErrors.entries()].map(([id, msg]) => `${id}: ${msg}`).join(' ')}
    </p>
  ) : null;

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
                onLegendToggle={onLegendToggle}
                loadingIds={loadingLayers}
                footer={loadErrors}
              />
            ) : null
          }
          legend={
            !mapFailed && legendRows.length > 0 ? (
              <MapLegend
                rows={legendRows}
                groups={WEATHER_MAP_LEGEND_GROUP_SPECS}
                title="Legend"
                ariaLabel="Weather map legend"
                notes={<WeatherBasemapNote />}
                extraControls={<WeatherMapRadarControls />}
                open={legendOpen}
                onOpenChange={setLegendOpen}
                onToggle={onLegendToggle}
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
