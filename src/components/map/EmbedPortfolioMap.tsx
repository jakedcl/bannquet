'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Map as MlMap } from 'maplibre-gl';
import { EmbeddedMapShell } from '@/components/map/EmbeddedMapShell';
import { openMapPopup } from '@/components/map/mount-popup';
import {
  EMBED_FISHING_LEGEND_IDS,
  EMBED_MAP_OPEN_HREF,
  EMBED_MAP_OPEN_LABEL,
  formatEmbedLastUpdated,
  type EmbedPortfolioMapMode,
  type EmbedPortfolioMapPayload,
} from '@/lib/maps/embed-portfolio-map';
import { syncFishingMapLayer } from '@/lib/maps/layers/fishing';
import { fishingPlacePopupModel } from '@/lib/maps/layers/fishing-popup';
import { ensureRelatedLinksSlice } from '@/lib/maps/related-links-slice';
import {
  mountWeatherLayers,
  setWeatherData,
  type WeatherGeoLayers,
} from '@/lib/maps/layers/weather-map-layers';
import {
  weatherControlsFromSavedIds,
  weatherEnabledFromControls,
  type WeatherControls,
} from '@/lib/maps/objects/weather-controls';
import { prepareWeatherMapDisplayObjects } from '@/lib/maps/objects/weather-display-objects';
import type { MapObject } from '@/lib/maps/objects/types';
import type { WeatherMapLazyResult } from '@/lib/mountain-weather/weather-map-lazy';
import { fishingPmtilesBaseUrl } from '@/lib/maps/fishing-tiles-config';
import { mapCreditLine } from '@/lib/maps/map';
import { whenMapStyleReady } from '@/lib/maps/map-style-ready';

const WEATHER_EMBED_CONTROLS: WeatherControls = weatherControlsFromSavedIds([
  'stations',
  'station:summit',
  'station:mountainside',
  'station:road',
  'station:airport',
  'station:weather',
  'station:observer',
]);

type LayerCleanup = (() => void) | null;

export function EmbedPortfolioMap({ payload }: { payload: EmbedPortfolioMapPayload }) {
  const [mode, setMode] = useState<EmbedPortfolioMapMode>('fishing');
  const [lastUpdatedLine, setLastUpdatedLine] = useState(() =>
    formatEmbedLastUpdated(payload.lastUpdatedIso),
  );
  const [mapCredit, setMapCredit] = useState('');
  const mapRef = useRef<MlMap | null>(null);
  const fishingCleanupRef = useRef<LayerCleanup>(null);
  const weatherCleanupRef = useRef<LayerCleanup>(null);
  const popupOpenedRef = useRef(false);
  const popupRef = useRef<ReturnType<typeof openMapPopup> | null>(null);
  const [dynamicWeather, setDynamicWeather] = useState<MapObject[]>([]);
  const weatherLazyLoaded = useRef(false);

  const weatherEnabled = useMemo(() => weatherEnabledFromControls(WEATHER_EMBED_CONTROLS), []);
  const weatherObjects = useMemo(
    () => prepareWeatherMapDisplayObjects([...payload.weatherObjects, ...dynamicWeather], weatherEnabled),
    [payload.weatherObjects, dynamicWeather, weatherEnabled],
  );
  const emptyGeo: WeatherGeoLayers = useMemo(() => ({}), []);

  useEffect(() => {
    const tick = () => setLastUpdatedLine(formatEmbedLastUpdated(payload.lastUpdatedIso));
    tick();
    const id = window.setInterval(tick, 60_000);
    return () => window.clearInterval(id);
  }, [payload.lastUpdatedIso]);

  const closePopup = useCallback(() => {
    popupRef.current?.remove();
    popupRef.current = null;
  }, []);

  const openFeaturedGaugePopup = useCallback(
    (map: MlMap) => {
      if (popupOpenedRef.current) return;
      popupOpenedRef.current = true;
      closePopup();
      const { featured } = payload;
      const props: Record<string, string | undefined> = {
        kind: featured.kind,
        name: featured.name,
        href: featured.href ?? undefined,
        external: featured.external ? 'true' : undefined,
        site: featured.site ?? undefined,
        status: featured.status ?? undefined,
        flow: featured.flow ?? undefined,
        flowAt: featured.flowAt ?? undefined,
      };
      void ensureRelatedLinksSlice().then(() => {
        popupRef.current = openMapPopup(
          map,
          { lng: featured.lng, lat: featured.lat },
          fishingPlacePopupModel(props, { lng: featured.lng, lat: featured.lat }),
        );
      });
    },
    [closePopup, payload],
  );

  const syncFishing = useCallback(
    (map: MlMap) => {
      const origin = window.location.origin;
      syncFishingMapLayer(map, true, {
        origin,
        places: payload.places,
        parking: [],
        putIns: [],
        legendEnabled: EMBED_FISHING_LEGEND_IDS,
      });
      fishingCleanupRef.current = () => {
        syncFishingMapLayer(map, false, { origin, places: [] });
      };
      map.once('idle', () => openFeaturedGaugePopup(map));
    },
    [openFeaturedGaugePopup, payload.places],
  );

  const syncWeather = useCallback(
    (map: MlMap) => {
      closePopup();
      popupOpenedRef.current = false;
      weatherCleanupRef.current = mountWeatherLayers(map);
      setWeatherData(map, weatherObjects, weatherEnabled, emptyGeo);
      if (!weatherLazyLoaded.current) {
        weatherLazyLoaded.current = true;
        void fetch('/api/weather/map/layer?layer=observations', { credentials: 'same-origin' })
          .then((response) => (response.ok ? (response.json() as Promise<WeatherMapLazyResult>) : null))
          .then((result) => {
            if (result && 'objects' in result && result.objects?.length) {
              setDynamicWeather(result.objects);
            }
          })
          .catch(() => {
            /* stations still render from config */
          });
      }
    },
    [closePopup, emptyGeo, weatherEnabled, weatherObjects],
  );

  const applyMode = useCallback(
    (map: MlMap, next: EmbedPortfolioMapMode) => {
      if (!map.isStyleLoaded()) return;
      fishingCleanupRef.current?.();
      fishingCleanupRef.current = null;
      weatherCleanupRef.current?.();
      weatherCleanupRef.current = null;
      closePopup();
      if (next === 'fishing') {
        popupOpenedRef.current = false;
        syncFishing(map);
      } else {
        syncWeather(map);
      }
    },
    [closePopup, syncFishing, syncWeather],
  );

  const onStyleReady = useCallback(
    (map: MlMap) => {
      mapRef.current = map;
      const updateCredit = () => {
        const center = map.getCenter();
        setMapCredit(mapCreditLine('topo', center));
      };
      updateCredit();
      map.on('moveend', updateCredit);
      applyMode(map, mode);
    },
    [applyMode, mode],
  );

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    whenMapStyleReady(map, () => applyMode(map, mode));
  }, [applyMode, mode]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || mode !== 'weather') return;
    setWeatherData(map, weatherObjects, weatherEnabled, emptyGeo);
  }, [emptyGeo, mode, weatherEnabled, weatherObjects]);

  useEffect(
    () => () => {
      fishingCleanupRef.current?.();
      weatherCleanupRef.current?.();
      closePopup();
    },
    [closePopup],
  );

  const pmtilesNote = fishingPmtilesBaseUrl() ? null : 'Vector tiles off in this environment.';

  return (
    <div className="embed-map flex h-[100dvh] min-h-[360px] w-full flex-col bg-page">
      <div className="flex shrink-0 items-center justify-between gap-2 border-b border-line px-3 py-2">
        <div
          className="inline-flex rounded-pill border border-line bg-surface p-0.5 text-xs font-bold"
          role="tablist"
          aria-label="Map layer"
        >
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'fishing'}
            className={`rounded-pill px-3 py-1 ${mode === 'fishing' ? 'bg-brand text-ink-on-brand' : 'text-ink-2'}`}
            onClick={() => setMode('fishing')}
          >
            Fishing
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'weather'}
            className={`rounded-pill px-3 py-1 ${mode === 'weather' ? 'bg-brand text-ink-on-brand' : 'text-ink-2'}`}
            onClick={() => setMode('weather')}
          >
            Conditions
          </button>
        </div>
        <a
          href={EMBED_MAP_OPEN_HREF}
          target="_blank"
          rel="noopener noreferrer"
          className="shrink-0 text-xs font-bold text-brand underline-offset-2 hover:underline"
        >
          {EMBED_MAP_OPEN_LABEL}
        </a>
      </div>
      <div className="relative min-h-0 flex-1">
        <EmbeddedMapShell
          className="absolute inset-0 h-full w-full"
          center={{ lng: payload.view.lng, lat: payload.view.lat }}
          zoom={payload.view.zoom}
          basemap="topo"
          mapOptions={{ cooperativeGestures: true }}
          onStyleReady={(map) => {
            onStyleReady(map);
          }}
        />
      </div>
      <footer className="shrink-0 space-y-0.5 border-t border-line px-3 py-2 text-[11px] leading-snug text-ink-2">
        <p className="font-bold text-ink">{lastUpdatedLine}</p>
        {pmtilesNote ? <p>{pmtilesNote}</p> : null}
        <p className="opacity-90">{mapCredit}</p>
      </footer>
    </div>
  );
}