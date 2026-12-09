'use client';

import dynamic from 'next/dynamic';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { MapLayersPanel } from '@/components/map/MapLayersPanel';
import { MapLegend, type MapLegendRow } from '@/components/map/MapLegend';
import { GROUP_MAP_BASEMAPS, type BasemapId } from '@/lib/map';
import {
  loadMapLegendCheckedIds,
  saveMapLegendCheckedIds,
  type MapLegendGroupSpec,
  type MapLegendSwatch,
} from '@/lib/maps/map-legend';
import {
  isMapBaseMode,
  loadMapBaseMode,
  persistMapBaseMode,
  type MapBaseMode,
} from '@/lib/maps/map-base-mode';
import {
  defaultWeatherLegendEnabled,
  toggleWeatherLegendEnabled,
  weatherLegendGroups,
  weatherLegendLayerIsLazy,
} from '@/lib/map-object/weather-legend';
import {
  WEATHER_MAP_AVALANCHE_FILL,
  WEATHER_MAP_AVALANCHE_LINE,
  WEATHER_MAP_OVERLAY_FILLS,
  WEATHER_MAP_PIN_COLORS,
  WEATHER_MAP_SNOW_GRADIENT_STOPS,
} from '@/lib/map-object/weather-map-paint';
import type { MapLegendGroupId, MapLegendToggle, MapObject } from '@/lib/map-object/types';
import type { WeatherMapLazyResult } from '@/lib/mountain-weather/weather-map-lazy';
import { weatherMapListItems, type WeatherMapListItem } from '@/lib/mountain-weather/weather-map-list';
import { useMediaQuery } from '@/lib/use-media-query';

const WeatherMapCanvas = dynamic(
  () => import('./WeatherMapCanvas').then((mod) => mod.WeatherMapCanvas),
  { ssr: false, loading: () => <div className="h-full w-full animate-pulse bg-surface-gray" aria-busy="true" /> },
);

import type { WeatherMapInventoryRow } from '@/lib/map-object/weather-map-inventory';

const WEATHER_LEGEND_GROUPS: readonly MapLegendGroupSpec[] = [
  { id: 'stations', label: 'Stations', defaultOpen: false },
  { id: 'overlays', label: 'Overlays', defaultOpen: false },
];

const WEATHER_SNOW_GRADIENT: MapLegendSwatch = {
  kind: 'gradient',
  stops: WEATHER_MAP_SNOW_GRADIENT_STOPS,
};

function weatherLegendSwatch(id: MapLegendGroupId): MapLegendSwatch {
  if (id === 'snow') return WEATHER_SNOW_GRADIENT;
  if (id === 'avalanche') {
    return { kind: 'fill', color: WEATHER_MAP_AVALANCHE_FILL, borderColor: WEATHER_MAP_AVALANCHE_LINE };
  }
  if (id === 'alerts') return { kind: 'fill', color: WEATHER_MAP_OVERLAY_FILLS.alerts };
  if (id === 'forecast-zones') return { kind: 'fill', color: WEATHER_MAP_OVERLAY_FILLS.zones };
  if (id === 'spc-outlook') return { kind: 'fill', color: WEATHER_MAP_OVERLAY_FILLS.spc };
  if (id === 'places') return { kind: 'dot', color: WEATHER_MAP_PIN_COLORS['weather-place'] };
  if (id === 'forecast') return { kind: 'dot', color: WEATHER_MAP_PIN_COLORS['weather-forecast'] };
  if (id === 'observations') return { kind: 'dot', color: WEATHER_MAP_PIN_COLORS['weather-observation'] };
  if (id === 'webcams') return { kind: 'dot', color: WEATHER_MAP_PIN_COLORS['weather-webcam'] };
  if (id === 'avg-guidance') return { kind: 'dot', color: WEATHER_MAP_PIN_COLORS['weather-avg'] };
  if (id === 'lsr-snow') return { kind: 'dot', color: WEATHER_MAP_PIN_COLORS['weather-lsr'] };
  if (id === 'air-quality') return { kind: 'dot', color: WEATHER_MAP_PIN_COLORS['weather-aqi'] };
  if (id === 'drought') return { kind: 'dot', color: WEATHER_MAP_PIN_COLORS['weather-drought'] };
  return { kind: 'dot', color: WEATHER_MAP_PIN_COLORS['weather-station'] };
}

function weatherLegendGroup(id: MapLegendGroupId): string | undefined {
  if (id === 'stations' || id.startsWith('station:')) return 'stations';
  if (
    id === 'avalanche' ||
    id === 'avg-guidance' ||
    id === 'alerts' ||
    id === 'lsr-snow' ||
    id === 'air-quality' ||
    id === 'forecast-zones' ||
    id === 'spc-outlook' ||
    id === 'drought'
  ) {
    return 'overlays';
  }
  return undefined;
}

function toWeatherLegendRows(
  toggles: MapLegendToggle[],
  loadingIds: ReadonlySet<MapLegendGroupId>,
): MapLegendRow[] {
  return toggles.map((toggle) => ({
    id: toggle.id,
    label: toggle.label,
    swatch: weatherLegendSwatch(toggle.id),
    count: toggle.count,
    checked: toggle.enabled,
    group: weatherLegendGroup(toggle.id),
    loading: loadingIds.has(toggle.id),
  }));
}

export function WeatherMapExplorer({
  staticObjects,
  unmappedRows,
}: {
  staticObjects: MapObject[];
  unmappedRows: WeatherMapInventoryRow[];
}) {
  const isDesktop = useMediaQuery('(min-width: 768px)', true);
  const [basemap, setBasemap] = useState<MapBaseMode>(() =>
    typeof window === 'undefined' ? 'topo' : loadMapBaseMode(),
  );
  const [layersOpen, setLayersOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [enabled, setEnabled] = useState<Set<MapLegendGroupId>>(() => {
    const defaults = defaultWeatherLegendEnabled(staticObjects);
    if (typeof window === 'undefined') return defaults;
    return loadMapLegendCheckedIds('weather', defaults) as Set<MapLegendGroupId>;
  });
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
    if (!isMapBaseMode(next)) return;
    setBasemap(next);
    persistMapBaseMode(next);
  };

  const legendRows = useMemo(() => toWeatherLegendRows(legend, loadingLayers), [legend, loadingLayers]);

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

  const onLegendToggle = (id: string) => {
    const groupId = id as MapLegendGroupId;
    setEnabled((current) => {
      const next = toggleWeatherLegendEnabled(current, groupId);
      saveMapLegendCheckedIds('weather', next);
      return next;
    });
    if (!enabled.has(groupId)) ensureLazy(groupId);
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
          <>
            <MapLayersPanel
              open={layersOpen}
              onOpenChange={setLayersOpen}
              anchorRef={controlsRef}
              basemap={basemap}
              onBasemapChange={setBasemapPersist}
              basemapOptions={GROUP_MAP_BASEMAPS}
              sections={[]}
              onLegendToggle={onLegendToggle}
            />
            <MapLegend
              rows={legendRows}
              groups={WEATHER_LEGEND_GROUPS}
              onToggle={onLegendToggle}
              extraControls={
                layerErrors.size > 0 ? (
                  <p className="text-caption text-ink-2">
                    {[...layerErrors.entries()].map(([id, msg]) => `${id}: ${msg}`).join(' ')}
                  </p>
                ) : null
              }
            />
          </>
        ) : null}
      </div>
    </div>
  );
}