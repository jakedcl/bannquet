'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { Map as MlMap } from 'maplibre-gl';
import { Card } from '@/components/hub/Card';
import { FilterPills } from '@/components/ui/FilterPills';
import { EmbeddedMapShell } from '@/components/map/EmbeddedMapShell';
import { MapUnavailableFallback } from '@/components/mountain-weather/MapUnavailableFallback';
import { mountWeatherBackground } from '@/lib/maps/layers/weather-map-layers';
import { MAP_CENTER } from '@/lib/maps/map';
import { canUseWebGl2 } from '@/lib/maps/map-webgl';
import { mountWpcWssiLayers, setWpcWssiGeoJson } from '@/lib/maps/wpc-wssi-map-layers';
import type { WeatherMapLazyResult } from '@/lib/mountain-weather/weather-map-lazy';
import {
  WPC_WSSI_LEGEND_ROWS,
  WPC_WSSI_PAGE_URL,
  WPC_WSSI_PERIOD_OPTIONS,
  wpcWssiQuietLabel,
  type WpcWssiPeriod,
} from '@/lib/maps/wpc-wssi';

type WinterStormImpactsMapCardProps = {
  /** On the Radar tab, show a Radar underlay toggle. */
  showRadarToggle?: boolean;
  className?: string;
};

const EMPTY: GeoJSON.FeatureCollection = { type: 'FeatureCollection', features: [] };

export function WinterStormImpactsMapCard({ showRadarToggle = false, className = '' }: WinterStormImpactsMapCardProps) {
  const mapRef = useRef<MlMap | null>(null);
  const radarUnmountRef = useRef<(() => void) | null>(null);
  const wssiUnmountRef = useRef<(() => void) | null>(null);
  const [period, setPeriod] = useState<WpcWssiPeriod>('days1-3');
  const [radarOn, setRadarOn] = useState(showRadarToggle);
  const [wssiOn, setWssiOn] = useState(true);
  const [geojson, setGeojson] = useState<GeoJSON.FeatureCollection>(EMPTY);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [mapFailed, setMapFailed] = useState(!canUseWebGl2());

  const remountWssi = useCallback(
    (map: MlMap) => {
      wssiUnmountRef.current?.();
      wssiUnmountRef.current = mountWpcWssiLayers(map);
      setWpcWssiGeoJson(map, wssiOn ? geojson : EMPTY);
    },
    [geojson, wssiOn],
  );

  const syncRadar = useCallback(
    (map: MlMap, on: boolean) => {
      radarUnmountRef.current?.();
      radarUnmountRef.current = null;
      if (on) radarUnmountRef.current = mountWeatherBackground(map, 'imagery:radar');
      remountWssi(map);
    },
    [remountWssi],
  );

  const syncWssiLayers = useCallback(
    (map: MlMap) => {
      if (!wssiUnmountRef.current) remountWssi(map);
      else setWpcWssiGeoJson(map, wssiOn ? geojson : EMPTY);
    },
    [geojson, wssiOn, remountWssi],
  );

  const onStyleReady = useCallback(
    (map: MlMap) => {
      mapRef.current = map;
      syncRadar(map, radarOn);
      syncWssiLayers(map);
    },
    [radarOn, syncRadar, syncWssiLayers],
  );

  useEffect(() => {
    let cancelled = false;
    void fetch(
      `/api/weather/map/layer?layer=${encodeURIComponent('winter-storm-impacts')}&wssiPeriod=${encodeURIComponent(period)}`,
      { credentials: 'same-origin' },
    )
      .then((response) => (response.ok ? (response.json() as Promise<WeatherMapLazyResult>) : Promise.reject(new Error(String(response.status)))))
      .then((result) => {
        if (cancelled) return;
        if ('error' in result && result.error) {
          setLoadError(result.error);
          setGeojson(EMPTY);
          return;
        }
        if ('geojson' in result && result.geojson) setGeojson(result.geojson);
        else setGeojson(EMPTY);
      })
      .catch(() => {
        if (!cancelled) {
          setLoadError('Winter storm impacts could not be loaded.');
          setGeojson(EMPTY);
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [period]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    syncRadar(map, radarOn);
  }, [radarOn, syncRadar]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    syncWssiLayers(map);
  }, [geojson, wssiOn, syncWssiLayers]);

  const quiet =
    wssiOn && !loading && !loadError && geojson.features.length === 0 ? wpcWssiQuietLabel(period) : null;

  if (mapFailed) {
    return (
      <Card title="Winter storm impacts" className={className}>
        <MapUnavailableFallback className="min-h-[280px] w-full rounded-panel" />
      </Card>
    );
  }

  return (
    <Card title="Winter storm impacts" className={className}>
      <div className="space-y-3 px-3.5 pb-3.5 pt-1">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <FilterPills
            label="Forecast window"
            value={period}
            options={WPC_WSSI_PERIOD_OPTIONS}
            onChange={(id) => {
              setLoading(true);
              setLoadError(null);
              setPeriod(id as WpcWssiPeriod);
            }}
          />
          <a href={WPC_WSSI_PAGE_URL} className="text-meta font-bold underline" target="_blank" rel="noopener noreferrer">
            NWS WPC
          </a>
        </div>
        {showRadarToggle ? (
          <div className="flex flex-wrap gap-2 text-sm">
            <ToggleChip pressed={radarOn} onClick={() => setRadarOn((v) => !v)} label="Radar" />
            <ToggleChip pressed={wssiOn} onClick={() => setWssiOn((v) => !v)} label="Winter storm impacts" />
          </div>
        ) : null}
        <ul className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-ink-2">
          {WPC_WSSI_LEGEND_ROWS.map((row) => (
            <li key={row.id} className="inline-flex items-center gap-1.5">
              <span className="inline-block h-2.5 w-2.5 rounded-sm border border-line" style={{ backgroundColor: row.color }} />
              {row.label}
            </li>
          ))}
        </ul>
        <div className="relative h-[min(52vh,380px)] w-full overflow-hidden rounded-panel border border-line">
          <EmbeddedMapShell
            className="h-full w-full"
            center={MAP_CENTER}
            zoom={5.3}
            onStyleReady={onStyleReady}
            onFailed={() => setMapFailed(true)}
            failedFallback={null}
          />
          {loading ? (
            <p className="pointer-events-none absolute left-3 top-3 rounded-panel bg-surface/90 px-2 py-1 text-xs font-bold text-ink-2">
              Loading impacts…
            </p>
          ) : null}
          {quiet ? (
            <p className="pointer-events-none absolute left-3 top-3 max-w-[18rem] rounded-panel bg-surface/90 px-2 py-1 text-sm">
              {quiet}
            </p>
          ) : null}
          {loadError ? (
            <p className="pointer-events-none absolute bottom-3 left-3 right-3 rounded-panel bg-surface/95 px-2 py-1 text-sm text-red-800">
              {loadError}
            </p>
          ) : null}
        </div>
      </div>
    </Card>
  );
}

function ToggleChip({ pressed, onClick, label }: { pressed: boolean; onClick: () => void; label: string }) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      onClick={onClick}
      className={`rounded-pill border px-3 py-1 text-xs font-bold ${pressed ? 'border-brand bg-brand text-ink-on-brand' : 'border-line bg-surface text-ink-2'}`}
    >
      {label}
    </button>
  );
}