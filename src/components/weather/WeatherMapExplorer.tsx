'use client';

import dynamic from 'next/dynamic';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { MapLegend } from '@/components/map/MapLegend';
import { MapLayersPanel } from '@/components/map/MapLayersPanel';
import { MapProfileHubSearch } from '@/components/map/MapProfileHubSearch';
import { WeatherBasemapNote } from '@/components/map/WeatherBasemapNote';
import { GROUP_MAP_BASEMAPS, type BasemapId } from '@/lib/map';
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
import { mapViewFromSearchParams } from '@/lib/map-view';
import {
  defaultWeatherLegendEnabled,
  toggleWeatherLegendEnabled,
  weatherLegendLayerIsLazy,
} from '@/lib/map-object/weather-legend';
import type { MapLegendGroupId } from '@/lib/map-object/types';
import type { MapObject } from '@/lib/map-object/types';
import type { WeatherMapLazyResult } from '@/lib/mountain-weather/weather-map-lazy';
import { useMediaQuery } from '@/lib/use-media-query';
import { WeatherMapRadarControls } from './WeatherMapRadarControls';

const WeatherMapCanvas = dynamic(
  () => import('./WeatherMapCanvas').then((mod) => mod.WeatherMapCanvas),
  { ssr: false, loading: () => <div className="h-full w-full animate-pulse bg-surface-gray" aria-busy="true" /> },
);

import type { WeatherMapInventoryRow } from '@/lib/map-object/weather-map-inventory';

export function WeatherMapExplorer({
  staticObjects,
  unmappedRows: _unmappedRows,
}: {
  staticObjects: MapObject[];
  unmappedRows: WeatherMapInventoryRow[];
}) {
  const isDesktop = useMediaQuery('(min-width: 768px)', true);
  const [basemap, setBasemap] = useState<MapBaseMode>(() =>
    typeof window === 'undefined' ? 'topo' : loadMapBaseMode(),
  );
  const [layersOpen, setLayersOpen] = useState(false);
  const [threeD, setThreeD] = useState(false);
  const [enabled, setEnabled] = useState<Set<MapLegendGroupId>>(() => defaultWeatherLegendEnabled(staticObjects));
  const [legendHydrated, setLegendHydrated] = useState(false);
  const [dynamicObjects, setDynamicObjects] = useState<MapObject[]>([]);
  const [geoLayers, setGeoLayers] = useState<Partial<Record<MapLegendGroupId, GeoJSON.FeatureCollection>>>({});
  const [loadingLayers, setLoadingLayers] = useState<Set<MapLegendGroupId>>(new Set());
  const [layerErrors, setLayerErrors] = useState<Map<MapLegendGroupId, string>>(new Map());
  const [mapFailed, setMapFailed] = useState(false);
  const [focus, setFocus] = useState<{ key: string; seq: number } | null>(null);
  const mapViewQuery = useMemo(() => {
    if (typeof window === 'undefined') return null;
    try {
      return mapViewFromSearchParams(new URL(window.location.href).searchParams);
    } catch {
      return null;
    }
  }, []);
  const controlsRef = useRef<HTMLDivElement | null>(null);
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
    />
  );

  return (
    <div className="hub relative flex h-full w-full overflow-hidden overscroll-none bg-surface-gray">
      {isDesktop ? (
        <aside aria-label="Weather map search" className="flex h-full w-[360px] shrink-0 flex-col overflow-hidden border-r border-hairline bg-surface px-2 py-3">
          {searchAside}
        </aside>
      ) : null}

      <div className="relative min-h-0 min-w-0 flex-1">
        <div ref={controlsRef} className="pointer-events-none absolute right-3 top-3 z-10 h-0 w-0" aria-hidden />
        {mapFailed ? (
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
          />
        )}

        {!mapFailed && legendRows.length > 0 ? (
          <MapLegend
            rows={legendRows}
            groups={WEATHER_MAP_LEGEND_GROUP_SPECS}
            title="Legend"
            ariaLabel="Weather map legend"
            notes={<WeatherBasemapNote />}
            extraControls={<WeatherMapRadarControls />}
            onToggle={onLegendToggle}
          />
        ) : null}

        {!mapFailed ? (
          <MapLayersPanel
            open={layersOpen}
            onOpenChange={setLayersOpen}
            anchorRef={controlsRef}
            basemap={basemap}
            onBasemapChange={setBasemapPersist}
            basemapOptions={GROUP_MAP_BASEMAPS}
            sections={[]}
            onLegendToggle={onLegendToggle}
            loadingIds={loadingLayers}
            footer={
              layerErrors.size > 0 ? (
                <p className="px-2 pb-1 text-caption text-ink-2">
                  {[...layerErrors.entries()].map(([id, msg]) => `${id}: ${msg}`).join(' ')}
                </p>
              ) : null
            }
            trailingControls={(
              <button
                type="button"
                aria-pressed={threeD}
                aria-label={threeD ? 'Switch to flat map' : 'Switch to 3D terrain'}
                onClick={() => setThreeD((current) => !current)}
                className={`btn ui-press flex h-11 w-11 items-center justify-center !p-0 text-sm font-bold ${threeD ? 'btn-green' : 'text-ink'}`}
              >
                3D
              </button>
            )}
          />
        ) : null}

        {!isDesktop && !mapFailed ? (
          <div className="absolute inset-x-0 bottom-0 z-20 max-h-[45%] rounded-t-panel border-t border-hairline bg-surface p-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] shadow-panel">
            {searchAside}
          </div>
        ) : null}
      </div>
    </div>
  );
}