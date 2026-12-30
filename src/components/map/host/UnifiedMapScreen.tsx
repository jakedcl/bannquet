'use client';

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { MapOverlayLayout } from '@/components/map/MapOverlayLayout';
import { MapThreeDButton, MapZoomControls } from '@/components/map/MapZoomControls';
import { BackcountryBasemapNote } from '@/components/map/BackcountryBasemapNote';
import { FishingBasemapNote } from '@/components/map/FishingBasemapNote';
import { WeatherBasemapNote } from '@/components/map/WeatherBasemapNote';
import { HostedMap } from './HostedMap';
import { useMapHost } from './MapHostProvider';
import { CommunityLayers } from './CommunityLayers';
import {
  UnifiedMapSidebarBrowse,
  UnifiedMapSidebarCollapseButton,
  UnifiedMapSidebarDetail,
} from './UnifiedMapSidebar';
import { useSyncMapLayersUrl } from '@/components/map/useMapLegendLayersUrl';
import { isMapBaseMode, type MapBaseMode } from '@/lib/maps/map-base-mode';
import {
  syncBackcountryMapLayer,
  backcountryPinDetailForId,
} from '@/lib/maps/layers/backcountry';
import { backcountryPopupModel } from '@/lib/maps/layers/backcountry-popup';
import {
  syncFishingMapLayer,
} from '@/lib/maps/layers/fishing';
import {
  fishingCommunityPutInPopupModel,
  safeFishingPopupModel,
} from '@/lib/maps/layers/fishing-popup';
import {
  mountWeatherBackground,
  mountWeatherLayers,
  playWeatherRadarLoop,
  setWeatherData,
} from '@/lib/maps/layers/weather-map-layers';
import { weatherEnabledFromControls } from '@/lib/maps/objects/weather-controls';
import { weatherLegendLayerIsLazy } from '@/lib/maps/objects/weather-legend';
import { weatherRasterTiles } from '@/lib/maps/weather-raster-tiles';
import { ensureRelatedLinksSlice } from '@/lib/maps/related-links-slice';
import type { WeatherMapLazyResult } from '@/lib/mountain-weather/weather-map-lazy';
import { prepareWeatherMapDisplayObjects } from '@/lib/maps/objects/weather-display-objects';
import type { FishingMapPlace } from '@/lib/fishing/map-places';
import type { CommunityPutIn } from '@/lib/fishing/community-put-ins';
import type { ParkingArea } from '@/lib/fishing/pfr';
import type { MapView } from '@/lib/maps/map-view';
import { mapViewFromSearchParams } from '@/lib/maps/map-view';
import type { MapObject } from '@/lib/maps/objects/types';
import type { MapLegendGroupId } from '@/lib/maps/objects/types';
import type { MapFeatureCollection } from '@/lib/posts';
import {
  exploreData,
  findItem,
  visibleItems,
  type Selection,
} from '@/lib/maps/map-explore';
import { readMapPreset, unifiedLegendValidIds } from '@/lib/maps/map-presets';
import { mapPresetLayerIds } from '@/lib/maps/map-scene/deep-link';
import {
  buildUnifiedMapLegendTopics,
  deriveMapStatesFromUnifiedChecked,
  loadUnifiedLegendCheckedIds,
  sameCheckedIds,
  starterUnifiedCheckedIds,
  toggleUnifiedLegendRow,
  unifiedDynamicCommunityLegendIds,
  UNIFIED_MAP_LEGEND_ID,
} from '@/lib/maps/unified-map-legend';
import { unifiedLegendTopicHasVisibleRows } from '@/lib/maps/unified-map-legend-layout';
import {
  unifiedCollapsedRowChecked,
  unifiedCollapsedRowSpec,
} from '@/lib/maps/unified-map-legend-rows';
import { weatherControlsFromSavedIds } from '@/lib/maps/objects/weather-controls';
import {
  loadUnifiedLegendTotalCounts,
  type UnifiedLegendTotalCounts,
} from '@/lib/maps/unified-map-legend-totals';
import { readMapLegendStoredIds, saveMapLegendCheckedIds } from '@/lib/maps/map-legend';
import { readMapLayersOverride } from '@/lib/maps/map-layers-url';
import { useMapDetail } from '@/components/map/useMapDetail';
import { mountUnifiedMapPopupClick } from '@/lib/maps/map-unified-popup-click';
import { trackMapLayerToggle } from '@/lib/maps/track-map-layer-toggle';
import type { WeatherMapInventoryRow } from '@/lib/maps/objects/weather-map-inventory';
import { communityDetailSelection } from '@/lib/maps/map-detail-selection';
import { useMediaQuery } from '@/lib/use-media-query';

export function UnifiedMapScreen({
  staticWeatherObjects,
  unmappedWeatherRows: _unmappedWeatherRows,
  communityPoints,
  communityLines,
  initialSelection,
  initialBasemap = null,
  initialView = null,
}: {
  staticWeatherObjects: MapObject[];
  unmappedWeatherRows: WeatherMapInventoryRow[];
  communityPoints: MapFeatureCollection;
  communityLines: MapFeatureCollection;
  initialSelection: Selection | null;
  initialBasemap?: MapBaseMode | null;
  initialView?: MapView | null;
}) {
  const host = useMapHost();
  const { map, ready, failed, baseMode, lookEpoch, setBaseMode, threeD, setThreeD, setCredit, frameView } = host;
  const isDesktop = useMediaQuery('(min-width: 768px)', true);
  const phone = !isDesktop;
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const mobilePanelRef = useRef<HTMLElement | null>(null);
  const [mobilePanelHeight, setMobilePanelHeight] = useState(0);

  const mapViewQuery = useMemo(() => {
    if (initialView) return initialView;
    if (typeof window === 'undefined') return null;
    try {
      return mapViewFromSearchParams(new URL(window.location.href).searchParams);
    } catch {
      return null;
    }
  }, [initialView]);

  const communityData = useMemo(
    () => exploreData(communityPoints, communityLines),
    [communityPoints, communityLines],
  );
  const communityObjects = communityData.objects;

  const [checkedIds, setCheckedIds] = useState<Set<string>>(starterUnifiedCheckedIds);
  /** True once the person turns a layer on or off. Only then are the layers saved as theirs. */
  const [layersTouched, setLayersTouched] = useState(false);
  /** True when a link without `?layers=` opens these same layers for anyone. */
  const [plainLayers, setPlainLayers] = useState(true);
  const [storageReady, setStorageReady] = useState(false);
  const [legendTotals, setLegendTotals] = useState<UnifiedLegendTotalCounts>({
    backcountry: {},
    fishing: {},
    weather: {},
    community: {},
  });
  const [radarLoop, setRadarLoop] = useState(true);
  const [weatherDynamic, setWeatherDynamic] = useState<MapObject[]>([]);
  const [geoLayers, setGeoLayers] = useState<Partial<Record<MapLegendGroupId, GeoJSON.FeatureCollection>>>({});
  const [loadingLayers, setLoadingLayers] = useState<Set<MapLegendGroupId>>(new Set());
  const [layerErrors, setLayerErrors] = useState<Map<MapLegendGroupId, string>>(new Map());
  const loadedLazy = useRef<Set<MapLegendGroupId>>(new Set());

  const [places, setPlaces] = useState<FishingMapPlace[]>([]);
  const [parking, setParking] = useState<ParkingArea[]>([]);
  const [putIns, setPutIns] = useState<CommunityPutIn[]>([]);

  const [selection, setSelection] = useState<Selection | null>(
    initialSelection && findItem(communityData, initialSelection) ? initialSelection : null,
  );

  const derived = useMemo(
    () => deriveMapStatesFromUnifiedChecked(checkedIds, communityObjects),
    [checkedIds, communityObjects],
  );

  const weatherObjectsRaw = useMemo(
    () => [...staticWeatherObjects, ...weatherDynamic],
    [staticWeatherObjects, weatherDynamic],
  );
  const weatherEnabled = useMemo(
    () => weatherEnabledFromControls(derived.weatherControls),
    [derived.weatherControls],
  );
  const weatherObjects = useMemo(
    () => prepareWeatherMapDisplayObjects(weatherObjectsRaw, weatherEnabled),
    [weatherObjectsRaw, weatherEnabled],
  );

  const communityItems = useMemo(
    () => visibleItems(communityData, derived.communityFilters),
    [communityData, derived.communityFilters],
  );
  const routeIds = useMemo(
    () => new Set(communityItems.filter((item) => item.kind === 'route').map((item) => item.id)),
    [communityItems],
  );
  const shownLines = useMemo<MapFeatureCollection>(
    () => ({
      type: 'FeatureCollection',
      features: communityLines.features.filter((f) => routeIds.has(String(f.properties.trackId ?? ''))),
    }),
    [communityLines, routeIds],
  );

  const legendLayoutInput = useMemo(
    () => ({
      checked: checkedIds,
      backcountryCounts: legendTotals.backcountry,
      backcountryEnabled: derived.backcountryEnabled,
      fishingCounts: legendTotals.fishing,
      weatherObjects,
      weatherControls: derived.weatherControls,
      weatherLoading: loadingLayers,
      communityObjects,
      communityFilters: derived.communityFilters,
      weatherTotalCounts: legendTotals.weather,
      communityTotalCounts: legendTotals.community,
      layerHints: {} as Record<string, string>,
    }),
    [checkedIds, legendTotals, derived, weatherObjects, loadingLayers, communityObjects],
  );

  const legendTopics = useMemo(() => buildUnifiedMapLegendTopics(legendLayoutInput), [legendLayoutInput]);

  const fishingPlaceCounts = useMemo(
    () => ({
      river: places.filter((row) => row.kind === 'River').length,
      lake: places.filter((row) => row.kind === 'Lake').length,
      stocking: places.filter((row) => row.kind === 'Stocking').length,
      parking: parking.length,
      putIns: putIns.length,
    }),
    [places, parking, putIns],
  );

  useEffect(() => {
    let cancelled = false;
    void loadUnifiedLegendTotalCounts({
      origin: window.location.origin,
      weatherObjects,
      communityObjects,
      placeCounts: fishingPlaceCounts,
    }).then((totals) => {
      if (!cancelled) setLegendTotals(totals);
    });
    return () => {
      cancelled = true;
    };
  }, [weatherObjects, communityObjects, fishingPlaceCounts]);

  const searchParams = useSearchParams();
  const hydratedRef = useRef(false);

  const dynamicLegendIds = useMemo(
    () => unifiedDynamicCommunityLegendIds(communityObjects),
    [communityObjects],
  );

  useSyncMapLayersUrl({
    mapId: UNIFIED_MAP_LEGEND_ID,
    dynamicValidIds: dynamicLegendIds,
    enabledIds: checkedIds,
    // The starting layers and a preset's own layers stay out of the address, so a copied link is short.
    ready: storageReady && (layersTouched || !plainLayers),
  });

  useEffect(() => {
    void fetch('/api/map/community?profile=fishing', { credentials: 'same-origin' })
      .then((response) => (response.ok ? (response.json() as Promise<{
        fishingPlaces: FishingMapPlace[];
        fishingParking: ParkingArea[];
        fishingPutIns: CommunityPutIn[];
      }>) : null))
      .then((data) => {
        if (!data) return;
        setPlaces(data.fishingPlaces ?? []);
        setParking(data.fishingParking ?? []);
        setPutIns(data.fishingPutIns ?? []);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (hydratedRef.current) return;
    hydratedRef.current = true;
    const params = new URLSearchParams(searchParams.toString());
    const valid = unifiedLegendValidIds(dynamicLegendIds);
    const urlOverride = readMapLayersOverride(params, valid);
    const stored = readMapLegendStoredIds(UNIFIED_MAP_LEGEND_ID);
    const preset = readMapPreset(params);
    const initial =
      urlOverride
      ?? (preset ? mapPresetLayerIds(preset) : null)
      ?? (stored === null
        ? starterUnifiedCheckedIds()
        : loadUnifiedLegendCheckedIds(stored, dynamicLegendIds, communityObjects));
    queueMicrotask(() => {
      setCheckedIds(initial);
      setPlainLayers(!urlOverride && (preset !== null || sameCheckedIds(initial, starterUnifiedCheckedIds())));
      setStorageReady(true);
    });
  }, [communityObjects, dynamicLegendIds, searchParams]);

  useEffect(() => {
    if (!storageReady || !layersTouched) return;
    saveMapLegendCheckedIds(UNIFIED_MAP_LEGEND_ID, checkedIds);
  }, [checkedIds, storageReady, layersTouched]);

  useEffect(() => {
    if (initialBasemap) setBaseMode(initialBasemap);
  }, [initialBasemap, setBaseMode]);

  useEffect(() => {
    if (!map) return;
    setCredit(baseMode, weatherRasterTiles(derived.weatherControls.background)?.attribution ?? null);
    frameView(mapViewQuery);
  }, [map, baseMode, derived.weatherControls.background, setCredit, frameView, mapViewQuery]);

  useEffect(() => {
    if (!map || !ready) return;
    syncBackcountryMapLayer(map, true, window.location.origin, {
      legendEnabled: derived.backcountryEnabled,
      hidePeaksAtMountainPlaces: derived.weatherControls.points.has('places'),
      delegatePopupClicks: true,
    });
  }, [map, ready, derived.backcountryEnabled, derived.weatherControls.points, lookEpoch]);

  useEffect(() => {
    if (!map || !ready) return;
    syncFishingMapLayer(map, true, {
      origin: window.location.origin,
      places,
      parking,
      putIns,
      legendEnabled: derived.fishingEnabled,
      delegatePopupClicks: true,
    });
  }, [map, ready, derived.fishingEnabled, lookEpoch, places, parking, putIns]);

  useEffect(() => {
    if (!map) return;
    return () => {
      syncBackcountryMapLayer(map, false, window.location.origin);
      syncFishingMapLayer(map, false, { origin: window.location.origin, places: [] });
    };
  }, [map]);

  useEffect(() => {
    if (!map || !ready) return;
    return mountWeatherLayers(map, { delegatePopupClicks: true });
  }, [map, ready, lookEpoch]);
  useEffect(() => {
    if (map && ready) setWeatherData(map, weatherObjects, weatherEnabled, geoLayers);
  }, [map, ready, lookEpoch, weatherObjects, weatherEnabled, geoLayers]);
  useEffect(() => {
    if (!map || !ready) return;
    return mountWeatherBackground(map, derived.weatherControls.background);
  }, [map, ready, lookEpoch, derived.weatherControls.background]);
  useEffect(() => {
    if (!map || !ready) return;
    return playWeatherRadarLoop(map, derived.weatherControls.background, radarLoop);
  }, [map, ready, lookEpoch, derived.weatherControls.background, radarLoop]);

  const ensureLazy = useCallback((layerId: MapLegendGroupId) => {
    if (!weatherLegendLayerIsLazy(layerId)) return;
    if (loadedLazy.current.has(layerId)) return;
    setLoadingLayers((prev) => new Set(prev).add(layerId));
    void fetch(`/api/weather/map/layer?layer=${encodeURIComponent(layerId)}`, { credentials: 'same-origin' })
      .then((response) =>
        response.ok
          ? (response.json() as Promise<WeatherMapLazyResult>)
          : Promise.reject(new Error(String(response.status))),
      )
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
          setWeatherDynamic((prev) => [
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
    for (const id of weatherEnabled) ensureLazy(id);
    if (weatherEnabled.has('stations')) ensureLazy('observations');
  }, [weatherEnabled, ensureLazy]);

  const unifiedPopupCtx = useMemo(
    () => ({
      data: communityData,
      items: communityItems,
      origin: typeof window === 'undefined' ? '' : window.location.origin,
    }),
    [communityData, communityItems],
  );

  const mapDetail = useMapDetail({ map, phone, applyPadding: false, bottomInset: mobilePanelHeight });

  useLayoutEffect(() => {
    if (!phone) return;
    const panel = mobilePanelRef.current;
    if (!panel) return;
    const measure = () => setMobilePanelHeight(panel.clientHeight);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(panel);
    return () => observer.disconnect();
  }, [phone, mapDetail.open]);

  useEffect(() => {
    if (!map || !ready) return;
    return mountUnifiedMapPopupClick(map, unifiedPopupCtx, {
      onCommunitySelect: (member) => {
        setSelection(member ? { ...member, fly: false } : null);
      },
      onOpenDetail: ({ models, lngLat, communityHint }) => {
        if (communityHint) {
          mapDetail.openFromCommunity(communityHint.kind, communityHint.id, models, lngLat);
          return;
        }
        mapDetail.openDetail(models, lngLat, null);
      },
    });
  }, [map, ready, unifiedPopupCtx, mapDetail]);

  const openPinDeepLink = useCallback(
    async (pinId: string) => {
      await ensureRelatedLinksSlice();
      const putIn = putIns.find((row) => row.id === pinId);
      if (putIn) {
        const props = {
          name: putIn.title,
          who: putIn.who,
          href: `/pins/${putIn.id}`,
          thumb: putIn.thumbUrl ?? '',
        };
        const model = safeFishingPopupModel(() =>
          fishingCommunityPutInPopupModel(props, { lng: putIn.lng, lat: putIn.lat }),
        );
        if (model) {
          mapDetail.openFromCommunity('pin', putIn.id, [model], { lng: putIn.lng, lat: putIn.lat });
        }
        return true;
      }
      if (!map) return false;
      const row = backcountryPinDetailForId(map, pinId);
      if (!row) return false;
      mapDetail.openDetail(
        [backcountryPopupModel({ properties: row.properties, lng: row.lng, lat: row.lat })],
        { lng: row.lng, lat: row.lat },
        communityDetailSelection('pin', pinId),
      );
      return true;
    },
    [map, mapDetail, putIns],
  );

  useEffect(() => {
    if (!map || !ready) return;
    const params = new URLSearchParams(window.location.search);
    const pin = params.get('pin');
    if (!pin) return;
    const timer = window.setTimeout(() => {
      void openPinDeepLink(pin).then((opened) => {
        if (!opened) return;
        params.delete('pin');
        const query = params.toString();
        window.history.replaceState(window.history.state, '', `${window.location.pathname}${query ? `?${query}` : ''}`);
      });
    }, 400);
    return () => window.clearTimeout(timer);
  }, [map, ready, openPinDeepLink]);

  const loadErrors = [...layerErrors.entries()].filter(([id]) => weatherEnabled.has(id)).map(([id, msg]) => `${id}: ${msg}`);

  const legendNotes = (
    <div className="space-y-2">
      <BackcountryBasemapNote />
      <FishingBasemapNote />
      <WeatherBasemapNote />
    </div>
  );

  const onLegendToggle = useCallback((id: string) => {
    setLayersTouched(true);
    setCheckedIds((current) => {
      const next = toggleUnifiedLegendRow(current, id);
      const spec = unifiedCollapsedRowSpec(id);
      const nowOn = spec
        ? unifiedCollapsedRowChecked(spec, next, weatherControlsFromSavedIds(next))
        : next.has(id);
      trackMapLayerToggle(UNIFIED_MAP_LEGEND_ID, id, nowOn);
      return next;
    });
  }, []);

  const browsePanel = (
    <UnifiedMapSidebarBrowse
      baseMode={baseMode}
      onBasemapChange={(next) => {
        if (isMapBaseMode(next)) setBaseMode(next);
      }}
      legendTopics={legendTopics.filter(unifiedLegendTopicHasVisibleRows)}
      legendNotes={legendNotes}
      radarLoop={radarLoop}
      onRadarLoopChange={setRadarLoop}
      showRadarLoop={derived.weatherControls.background === 'imagery:radar'}
      layerErrors={loadErrors}
      onLegendToggle={onLegendToggle}
    />
  );

  const sidebarBody = mapDetail.open ? (
    <UnifiedMapSidebarDetail payloads={mapDetail.payloads} onBack={mapDetail.close} />
  ) : (
    browsePanel
  );

  const mapCanvas = failed ? (
    <div className="flex h-full items-center justify-center p-6 text-center text-meta text-ink-2">
      Map unavailable in this browser.
    </div>
  ) : (
    <>
      <HostedMap />
      {map && ready ? (
        <CommunityLayers
          data={communityData}
          items={communityItems}
          lines={shownLines}
          selection={selection}
          highlight={null}
          onSelect={setSelection}
          onPile={() => {}}
          pile={null}
          delegatedPopupClicks
          initialView={mapViewQuery}
          onUserPan={() => {}}
          bottomInset={phone ? mobilePanelHeight : 0}
          scrub={null}
        />
      ) : null}
    </>
  );

  const mapControls = failed ? null : (
    <>
      <MapZoomControls map={map} />
      <MapThreeDButton on={threeD} onToggle={() => setThreeD(!threeD)} />
    </>
  );

  if (phone) {
    return (
      <div className="flex h-full w-full flex-col overflow-hidden overscroll-none bg-surface-gray" data-strip="false">
        <div className="relative min-h-0 min-w-0 flex-1">
          <MapOverlayLayout phone map={mapCanvas} controls={mapControls} />
        </div>
        <aside
          ref={mobilePanelRef}
          aria-label="Map layers and details"
          className="flex max-h-[min(48dvh,24rem)] min-h-[12rem] shrink-0 flex-col overflow-hidden border-t border-hairline bg-surface px-2 py-2"
        >
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">{sidebarBody}</div>
        </aside>
      </div>
    );
  }

  return (
    <div className="flex h-full w-full overflow-hidden overscroll-none bg-surface-gray" data-strip="false">
      {sidebarOpen ? (
        <aside
          aria-label="Map layers and details"
          className="map-sidebar flex h-full shrink-0 flex-col overflow-hidden border-r border-hairline bg-surface px-2 py-3"
        >
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">{sidebarBody}</div>
        </aside>
      ) : null}
      <UnifiedMapSidebarCollapseButton
        sidebarOpen={sidebarOpen}
        onToggleSidebar={() => setSidebarOpen((value) => !value)}
      />
      <div className="min-h-0 min-w-0 flex-1">
        <MapOverlayLayout phone={false} map={mapCanvas} controls={mapControls} />
      </div>
    </div>
  );
}