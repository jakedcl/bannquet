'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { MapLayersButton, MapLayersPanelCard } from '@/components/map/MapLayersPanel';
import { UnifiedMapLegend } from '@/components/map/UnifiedMapLegend';
import { MapNotice, MapOverlayLayout } from '@/components/map/MapOverlayLayout';
import { MapCommandSearchButton } from '@/components/map/MapCommandSearchButton';
import { MapThreeDButton, MapZoomControls } from '@/components/map/MapZoomControls';
import { useMapChrome } from '@/components/map/useMapChrome';
import { BackcountryBasemapNote } from '@/components/map/BackcountryBasemapNote';
import { FishingBasemapNote } from '@/components/map/FishingBasemapNote';
import { WeatherBasemapNote } from '@/components/map/WeatherBasemapNote';
import { HostedMap } from './HostedMap';
import { useMapHost } from './MapHostProvider';
import { CommunityLayers } from './CommunityLayers';
import { useSyncMapLayersUrl } from '@/components/map/useMapLegendLayersUrl';
import { GROUP_MAP_BASEMAPS, type BasemapId } from '@/lib/maps/map';
import { isMapBaseMode, type MapBaseMode } from '@/lib/maps/map-base-mode';
import {
  syncBackcountryMapLayer,
  tryOpenBackcountryPinPopup,
} from '@/lib/maps/layers/backcountry';
import {
  FISHING_LINE_MIN_ZOOM,
  FISHING_POINT_MIN_ZOOM,
  syncFishingMapLayer,
  tryOpenFishingPutInPopup,
} from '@/lib/maps/layers/fishing';
import {
  mountWeatherBackground,
  mountWeatherLayers,
  playWeatherRadarLoop,
  setWeatherData,
} from '@/lib/maps/layers/weather-map-layers';
import { BACKCOUNTRY_POINT_MIN_ZOOM, BACKCOUNTRY_ZOOM_HINT_TRAILS } from '@/lib/maps/layers/backcountry-meta';
import { weatherEnabledFromControls } from '@/lib/maps/objects/weather-controls';
import { weatherLegendLayerIsLazy } from '@/lib/maps/objects/weather-legend';
import { weatherRasterTiles } from '@/lib/maps/weather-raster-tiles';
import type { WeatherMapLazyResult } from '@/lib/mountain-weather/weather-map-lazy';
import { prepareWeatherMapDisplayObjects } from '@/lib/maps/objects/weather-display-objects';
import type { FishingMapPlace } from '@/lib/fishing/map-places';
import type { CommunityPutIn } from '@/lib/fishing/community-put-ins';
import type { ParkingArea } from '@/lib/fishing/pfr';
import type { MapView } from '@/lib/maps/map-view';
import type { MapObject } from '@/lib/maps/objects/types';
import type { MapLegendGroupId } from '@/lib/maps/objects/types';
import type { MapFeatureCollection } from '@/lib/posts';
import {
  exploreData,
  findItem,
  visibleItems,
  type Selection,
} from '@/lib/maps/map-explore';
import { zoomNoticeText } from '@/lib/maps/map-zoom';
import { MAP_OVERLAY_AUTO_HIDE_MS, MAP_OVERLAY_FADE_MS } from '@/lib/maps/overlay-layout';
import { unifiedLegendValidIds } from '@/lib/maps/map-presets';
import {
  buildUnifiedMapLegendTopics,
  defaultUnifiedCheckedIds,
  deriveMapStatesFromUnifiedChecked,
  loadUnifiedLegendCheckedIds,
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
import { MapDetailDrawer } from '@/components/map/MapDetailDrawer';
import { useMapDetail } from '@/components/map/useMapDetail';
import { mountUnifiedMapPopupClick } from '@/lib/maps/map-unified-popup-click';
import { trackMapLayerToggle } from '@/lib/maps/track-map-layer-toggle';
import type { WeatherMapInventoryRow } from '@/lib/maps/objects/weather-map-inventory';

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
  const {
    isDesktop, snap, layersOpen, legendOpen, setLayersOpen, setLegendOpen, mapViewQuery,
  } = useMapChrome({ mapId: UNIFIED_MAP_LEGEND_ID, initialView, legendDefaultOpen: false });
  const phone = !isDesktop;

  const communityData = useMemo(
    () => exploreData(communityPoints, communityLines),
    [communityPoints, communityLines],
  );
  const communityObjects = communityData.objects;

  const [checkedIds, setCheckedIds] = useState<Set<string>>(() => defaultUnifiedCheckedIds());
  const [storageReady, setStorageReady] = useState(false);
  const [legendTotals, setLegendTotals] = useState<UnifiedLegendTotalCounts>({
    backcountry: {},
    fishing: {},
    weather: {},
    community: {},
  });
  const [zoom, setZoom] = useState(6.5);
  const [hint, setHint] = useState<'touch' | 'mouse' | null>(null);
  const hintTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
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

  const legendLayerHints = useMemo(() => ({} as Record<string, string>), []);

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
      layerHints: legendLayerHints,
    }),
    [
      checkedIds,
      legendTotals,
      derived,
      weatherObjects,
      loadingLayers,
      communityObjects,
      legendLayerHints,
    ],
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
    ready: storageReady,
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
    const migrated = loadUnifiedLegendCheckedIds(stored, dynamicLegendIds, communityObjects);
    const initial = urlOverride ?? migrated;
    queueMicrotask(() => {
      setCheckedIds(initial);
      setStorageReady(true);
    });
  }, [communityObjects, dynamicLegendIds, searchParams]);

  useEffect(() => {
    if (!storageReady) return;
    saveMapLegendCheckedIds(UNIFIED_MAP_LEGEND_ID, checkedIds);
  }, [checkedIds, storageReady]);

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
      delegatePopupClicks: true,
    });
  }, [map, ready, derived.backcountryEnabled, lookEpoch]);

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

  const mapDetail = useMapDetail({ map, phone });

  useEffect(() => {
    if (mapDetail.open) setLegendOpen(false);
  }, [mapDetail.open, setLegendOpen]);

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

  useEffect(() => {
    if (!map) return;
    const onZoom = () => setZoom(map.getZoom());
    onZoom();
    map.on('moveend', onZoom);
    return () => {
      map.off('moveend', onZoom);
    };
  }, [map]);

  useEffect(() => {
    if (!map || !ready) return;
    const params = new URLSearchParams(window.location.search);
    const pin = params.get('pin');
    if (!pin) return;
    const timer = window.setTimeout(() => {
      if (tryOpenFishingPutInPopup(map, pin) || tryOpenBackcountryPinPopup(map, pin)) {
        params.delete('pin');
        const query = params.toString();
        window.history.replaceState(window.history.state, '', `${window.location.pathname}${query ? `?${query}` : ''}`);
      }
    }, 400);
    return () => window.clearTimeout(timer);
  }, [map, ready, putIns]);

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

  const bcZoomText = zoomNoticeText(zoom, (level) => `Zoom in to level ${level}+ to load hiking trails.`);
  const fishLineText =
    zoom < FISHING_LINE_MIN_ZOOM ? `Zoom in to level ${FISHING_LINE_MIN_ZOOM}+ for river and lake outlines.` : null;
  const fishPointText =
    zoom < FISHING_POINT_MIN_ZOOM ? `Zoom in to level ${FISHING_POINT_MIN_ZOOM}+ for access sites and gauges.` : null;

  const loadErrors = [...layerErrors.entries()].filter(([id]) => weatherEnabled.has(id)).map(([id, msg]) => `${id}: ${msg}`);

  const legend =
    failed || legendTopics.every((topic) => !unifiedLegendTopicHasVisibleRows(topic)) ? null : (
    <UnifiedMapLegend
      topics={legendTopics}
      title="Legend"
      ariaLabel="Map legend"
      notes={
        <div className="space-y-2 text-caption text-ink-2">
          <p>
            Each topic is a short list of layers you can turn on together. Counts are whole-map totals. A blank count
            means overlapping parts are not summed twice.
          </p>
          <BackcountryBasemapNote />
          <FishingBasemapNote />
          <WeatherBasemapNote />
        </div>
      }
      extraControls={
        derived.weatherControls.background === 'imagery:radar' ? (
          <label className="flex items-center gap-2 text-caption font-bold">
            <input type="checkbox" checked={radarLoop} onChange={(event) => setRadarLoop(event.target.checked)} />
            Radar loop
          </label>
        ) : null
      }
      open={legendOpen}
      onOpenChange={setLegendOpen}
      onToggle={(id) => {
        setCheckedIds((current) => {
          const next = toggleUnifiedLegendRow(current, id);
          const spec = unifiedCollapsedRowSpec(id);
          const nowOn = spec
            ? unifiedCollapsedRowChecked(spec, next, weatherControlsFromSavedIds(next))
            : next.has(id);
          trackMapLayerToggle(UNIFIED_MAP_LEGEND_ID, id, nowOn);
          return next;
        });
      }}
    />
  );

  return (
    <div className="hub relative h-full w-full overflow-hidden overscroll-none bg-surface-gray" data-strip="false">
        <MapOverlayLayout
          phone={phone}
          map={
            failed ? (
              <div className="flex h-full items-center justify-center p-6 text-center text-meta text-ink-2">
                Map unavailable in this browser.
              </div>
            ) : (
              <>
                <HostedMap />
                <MapDetailDrawer
                  open={mapDetail.open}
                  phone={phone}
                  payloads={mapDetail.payloads}
                  onClose={mapDetail.close}
                />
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
                    bottomInset={0}
                    scrub={null}
                  />
                ) : null}
              </>
            )
          }
          notices={
            failed ? null : (
              <>
                <MapCommandSearchButton compact={phone} />
                {bcZoomText && ready ? <MapNotice autoHide>{bcZoomText}</MapNotice> : null}
                {fishLineText && ready ? <MapNotice autoHide>{fishLineText}</MapNotice> : null}
                {fishPointText && ready ? <MapNotice autoHide>{fishPointText}</MapNotice> : null}
                {zoom < BACKCOUNTRY_POINT_MIN_ZOOM && ready ? (
                  <MapNotice autoHide>{`Zoom in to level ${BACKCOUNTRY_ZOOM_HINT_TRAILS}+ for backcountry sites.`}</MapNotice>
                ) : null}
                {loadErrors.length > 0 ? (
                  <MapNotice>{loadErrors.join(' · ')}</MapNotice>
                ) : null}
                {hint ? (
                  <MapNotice tone="dark" autoHide>
                    {hint === 'touch'
                      ? 'Drag with two fingers up or down to tilt, twist to rotate, pinch to zoom.'
                      : 'Right-click and drag (or Ctrl + drag) to tilt and rotate. Scroll to zoom.'}
                  </MapNotice>
                ) : null}
              </>
            )
          }
          controls={
            failed ? null : (
              <>
                <MapZoomControls map={map} />
                <MapThreeDButton on={threeD} onToggle={() => changeThreeD(!threeD)} />
                <MapLayersButton open={layersOpen} onOpenChange={setLayersOpen} />
              </>
            )
          }
          layersPanel={
            !failed && layersOpen ? (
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
            ) : null
          }
          legend={legend}
          sheetSnap={snap}
        />
    </div>
  );
}