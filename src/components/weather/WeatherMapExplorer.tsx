'use client';

import dynamic from 'next/dynamic';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { MapLayersControl } from '@/components/map/MapLayersControl';
import { GROUP_MAP_BASEMAPS, normalizeBasemap, type BasemapId } from '@/lib/map';
import {
  defaultWeatherLegendEnabled,
  toggleWeatherLegendEnabled,
  weatherLegendGroups,
  weatherLegendLayerIsLazy,
} from '@/lib/map-object/weather-legend';
import type { MapLegendGroupId } from '@/lib/map-object/types';
import type { MapObject } from '@/lib/map-object/types';
import type { WeatherMapLazyResult } from '@/lib/mountain-weather/weather-map-lazy';
import { weatherMapListItems, type WeatherMapListItem } from '@/lib/mountain-weather/weather-map-list';
import { useMediaQuery } from '@/lib/use-media-query';

const WeatherMapCanvas = dynamic(
  () => import('./WeatherMapCanvas').then((mod) => mod.WeatherMapCanvas),
  { ssr: false, loading: () => <div className="h-full w-full animate-pulse bg-surface-gray" aria-busy="true" /> },
);

const BASEMAP_KEY = 'bannquet:weather-map-basemap';

function loadBasemap(): BasemapId {
  try {
    return normalizeBasemap(localStorage.getItem(BASEMAP_KEY)) ?? 'topo';
  } catch {
    return 'topo';
  }
}

import type { WeatherMapInventoryRow } from '@/lib/map-object/weather-map-inventory';

export function WeatherMapExplorer({
  staticObjects,
  unmappedRows,
}: {
  staticObjects: MapObject[];
  unmappedRows: WeatherMapInventoryRow[];
}) {
  const isDesktop = useMediaQuery('(min-width: 768px)', true);
  const [basemap, setBasemap] = useState<BasemapId>(() =>
    typeof window === 'undefined' ? 'topo' : loadBasemap(),
  );
  const [layersOpen, setLayersOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [enabled, setEnabled] = useState<Set<MapLegendGroupId>>(() => defaultWeatherLegendEnabled(staticObjects));
  const [dynamicObjects, setDynamicObjects] = useState<MapObject[]>([]);
  const [geoLayers, setGeoLayers] = useState<Partial<Record<MapLegendGroupId, GeoJSON.FeatureCollection>>>({});
  const [loadingLayers, setLoadingLayers] = useState<Set<MapLegendGroupId>>(new Set());
  const [layerErrors, setLayerErrors] = useState<Map<MapLegendGroupId, string>>(new Map());
  const [mapFailed, setMapFailed] = useState(false);
  const [focusKey, setFocusKey] = useState<string | null>(null);
  const controlsRef = useRef<HTMLDivElement | null>(null);
  const loadedLazy = useRef<Set<MapLegendGroupId>>(new Set());

  const allObjects = useMemo(() => [...staticObjects, ...dynamicObjects], [staticObjects, dynamicObjects]);

  const legend = useMemo(() => weatherLegendGroups(allObjects, enabled), [allObjects, enabled]);

  const listItems = useMemo(
    () => weatherMapListItems(allObjects, enabled, query, unmappedRows),
    [allObjects, enabled, query, unmappedRows],
  );

  const setBasemapPersist = (next: BasemapId) => {
    setBasemap(next);
    try {
      localStorage.setItem(BASEMAP_KEY, next);
    } catch {
      /* private mode */
    }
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
          setDynamicObjects((prev) => [...prev.filter((o) => !result.objects!.some((n) => n.id === o.id && n.type === o.type)), ...result.objects!]);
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

  const onLegendToggle = (id: MapLegendGroupId) => {
    setEnabled((current) => toggleWeatherLegendEnabled(current, id));
    if (!enabled.has(id)) ensureLazy(id);
  };

  const pick = (item: WeatherMapListItem) => {
    if (item.plottable && item.lng != null && item.lat != null) {
      setFocusKey(item.key);
    }
  };

  const enabledForMap = enabled;

  return (
    <div className="hub relative flex h-full w-full overflow-hidden overscroll-none bg-surface-gray">
      {isDesktop ? (
        <aside aria-label="Weather map list" className="flex h-full w-[360px] shrink-0 flex-col overflow-hidden border-r border-hairline bg-surface">
          <div className="flex shrink-0 items-center gap-2 px-4 py-3">
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search places, stations, webcams"
              aria-label="Search the weather map"
              className="input h-11 min-w-0 flex-1 !rounded-full !px-4"
            />
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto px-2 pb-4">
            <p className="px-2 py-1 text-caption text-ink-2">{listItems.length} items</p>
            <ul className="space-y-1">
              {listItems.map((item) => (
                <li key={item.key}>
                  <button
                    type="button"
                    onClick={() => pick(item)}
                    className="btn w-full !justify-start !px-3 !py-2 text-left text-sm"
                  >
                    <span className="block font-bold">{item.title}</span>
                    <span className="block text-caption text-ink-2">{item.subtitle}</span>
                    {item.listLocationNote ? (
                      <span className="block text-caption text-ink-3">{item.listLocationNote}</span>
                    ) : null}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </aside>
      ) : null}

      <div className="relative min-h-0 min-w-0 flex-1">
        {mapFailed ? (
          <div className="flex h-full items-center justify-center p-6 text-center text-meta text-ink-2">
            Map unavailable in this browser.
          </div>
        ) : (
          <WeatherMapCanvas
            key={basemap}
            objects={allObjects}
            enabled={enabledForMap}
            geoLayers={geoLayers}
            basemap={basemap}
            focusKey={focusKey}
            onMapError={() => setMapFailed(true)}
          />
        )}
        {!mapFailed ? (
          <MapLayersControl
            open={layersOpen}
            onOpenChange={setLayersOpen}
            menuRef={controlsRef}
            basemap={basemap}
            onBasemapChange={setBasemapPersist}
            basemapOptions={GROUP_MAP_BASEMAPS}
            legend={legend}
            onLegendToggle={onLegendToggle}
            legendLoadingIds={loadingLayers}
            footer={
              layerErrors.size > 0 ? (
                <p className="px-2 pb-1 text-caption text-ink-2">
                  {[...layerErrors.entries()].map(([id, msg]) => `${id}: ${msg}`).join(' ')}
                </p>
              ) : null
            }
          />
        ) : null}
      </div>
    </div>
  );
}