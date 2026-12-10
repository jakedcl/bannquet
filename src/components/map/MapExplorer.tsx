'use client';

import { useCallback, useDeferredValue, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import dynamic from 'next/dynamic';
import type { Map as MlMap } from 'maplibre-gl';
import { ReplayControls } from '@/components/routes/ReplayControls';
import { bindRouteMapReplay } from '@/components/map/routeMapReplay';
import { routeReplayActivity } from '@/lib/route-replay/activity';
import { enableReplayThreeD } from '@/lib/route-replay/replay-three-d';
import { ReplayController } from '@/lib/route-replay/replay-controller';
import { routeReplayTrack } from '@/lib/route-replay/replay-track';
import { GROUP_MAP_BASEMAPS, normalizeBasemap, type BasemapId } from '@/lib/maps/map';
import { mapViewFromSearchParams } from '@/lib/maps/map-view';
import type { MapView } from '@/lib/maps/map-view';
import type { FishingMapPlace } from '@/lib/fishing/map-places';
import type { ParkingArea } from '@/lib/fishing/pfr';
import {
  defaultBackcountryLegendEnabled,
  backcountryLegendToggles,
  toggleBackcountryLegend,
} from '@/lib/maps/layers/backcountry-legend-controls';
import {
  BACKCOUNTRY_POINT_MIN_ZOOM,
  BACKCOUNTRY_ZOOM_HINT_TRAILS,
} from '@/lib/maps/layers/backcountry-meta';
import {
  defaultFishingLegendEnabled,
  fishingLegendToggles,
  toggleFishingLegend,
} from '@/lib/maps/layers/fishing-legend-controls';
import {
  FISHING_LINE_MIN_ZOOM,
  FISHING_POINT_MIN_ZOOM,
} from '@/lib/maps/layers/fishing';
import type { MapLegendGroupId } from '@/lib/maps/objects/types';
import { groupedLegendSections } from '@/lib/maps/layers-panel';
import {
  buildCommunityMapLegendRows,
  COMMUNITY_MAP_LEGEND_ID,
  communityCheckedIds,
  communityPinChips,
  resolveCommunityLegendFilters,
} from '@/lib/maps/community-map-legend';
import {
  buildBackcountryMapLegendRows,
  defaultBackcountryMapLegendRows,
  BACKCOUNTRY_MAP_LEGEND_GROUP_SPECS,
  BACKCOUNTRY_MAP_LEGEND_ID,
  backcountryHubSearchGroupAllowed,
  backcountryLegendEnabledFromCheckedRowIds,
  resolveBackcountryLegendCheckedIds,
} from '@/lib/maps/backcountry-map-legend';
import {
  buildFishingMapLegendRows,
  defaultFishingMapLegendRows,
  FISHING_MAP_LEGEND_GROUP_SPECS,
  FISHING_MAP_LEGEND_ID,
  fishingHubSearchGroupAllowed,
  fishingLegendEnabledFromCheckedRowIds,
} from '@/lib/maps/fishing-map-legend';
import { BACKCOUNTRY_MAP_SEARCH_GROUPS, FISHING_MAP_SEARCH_GROUPS } from '@/lib/maps/map-hub-search';
import {
  resolveMapLegendCheckedIds,
  saveMapLegendCheckedIds,
} from '@/lib/maps/map-legend';
import type { MapExplorerProfile } from '@/lib/maps/map-types';
import {
  isMapBaseMode,
  loadMapBaseMode,
  persistMapBaseMode,
  type MapBaseMode,
} from '@/lib/maps/map-base-mode';
import { MAP_OVERLAY_AUTO_HIDE_MS, MAP_OVERLAY_FADE_MS } from '@/lib/maps/overlay-layout';
import { MapLayersButton, MapLayersPanelCard } from './MapLayersPanel';
import { MapNotice, MapOverlayLayout } from './MapOverlayLayout';
import { MapThreeDButton, MapZoomControls } from './MapZoomControls';
import { useMapOverlayPanels } from './useMapOverlayPanels';
import { MapLegend } from './MapLegend';
import { BackcountryBasemapNote } from './BackcountryBasemapNote';
import { FishingBasemapNote } from './FishingBasemapNote';
import {
  emptyFilters,
  exploreData,
  filterOptions,
  findItem,
  itemKey,
  linkedPhotosForRoute,
  nearbyPhotosForRoute,
  resultList,
  samePills,
  visibleItems,
  type ExploreFilters,
  type ItemKind,
  type MapItem,
  type Selection,
} from '@/lib/maps/map-explore';
import { toggleCommunityLegendFilter } from '@/lib/maps/objects/legend-filters';
import type { MapFeatureCollection } from '@/lib/posts';
import type { RouteScrubPoint } from '@/lib/route-elevation';
import type { SnapName } from '@/lib/sheet-snap';
import { useMediaQuery } from '@/lib/use-media-query';
import { DetailsPanel, FilterPills, PanelHeading, PinKindChips, ResultsList, SearchBar } from './ExplorePanel';
import { MapSheet } from './MapSheet';
import { MapProfileHubSearch } from './MapProfileHubSearch';
import { PileStrip } from './PileStrip';
import type { MapHubSearchItem } from '@/lib/maps/map-hub-search';

const ExploreCanvas = dynamic(() => import('./ExploreCanvas').then((mod) => mod.ExploreCanvas), {
  ssr: false,
  loading: () => <div className="h-full w-full animate-pulse bg-surface-gray" />,
});

type Member = { kind: ItemKind; id: string };

const BASEMAP_KEY = 'bannquet:map-basemap';
const BASEMAP_CHOSEN_KEY = 'bannquet:map-basemap-chosen';
const DEFAULT_BASEMAP: BasemapId = 'topo';

function savedBasemap(): BasemapId {
  try {
    const url = new URL(window.location.href);
    const fromQuery = normalizeBasemap(url.searchParams.get('basemap'));
    if (fromQuery) return fromQuery;
    if (window.localStorage.getItem(BASEMAP_CHOSEN_KEY) !== '1') return DEFAULT_BASEMAP;
    return normalizeBasemap(window.localStorage.getItem(BASEMAP_KEY)) ?? DEFAULT_BASEMAP;
  } catch {
    return DEFAULT_BASEMAP;
  }
}

/**
 * The /map page: the crew's routes, photos and pins on a full-screen map, with a sidebar (desktop) or a bottom
 * sheet (phone) holding search, filter pills, the results list and the details of whatever is open.
 */
export function MapExplorer({
  points,
  lines,
  initialSelection,
  initialBasemap = null,
  initialView = null,
  mapProfile = 'community',
  fishingPlaces,
  fishingParking,
}: {
  points: MapFeatureCollection;
  lines: MapFeatureCollection;
  initialSelection: Selection | null;
  initialBasemap?: BasemapId | null;
  /** Deep-link camera from the page. Wins over the Northeast start view. */
  initialView?: MapView | null;
  mapProfile?: MapExplorerProfile;
  fishingPlaces: FishingMapPlace[];
  fishingParking: ParkingArea[];
}) {
  const isCommunityMap = mapProfile === 'community';
  const isFishingMap = mapProfile === 'fishing';
  const isBackcountryMap = mapProfile === 'backcountry';
  const isProfileMap = isFishingMap || isBackcountryMap;
  const data = useMemo(() => exploreData(points, lines), [points, lines]);
  const isDesktop = useMediaQuery('(min-width: 768px)', true);
  const [selection, setSelection] = useState<Selection | null>(
    !isProfileMap && initialSelection && findItem(data, initialSelection) ? initialSelection : null,
  );
  const [snap, setSnap] = useState<SnapName>(!isProfileMap && initialSelection ? 'half' : 'peek');
  // Pills and search text are kept apart so typing never redraws the map.
  const [pills, setPills] = useState<ExploreFilters>(emptyFilters);
  const [query, setQuery] = useState('');
  const filters = useMemo(() => ({ ...pills, query }), [pills, query]);
  const setFilters = useCallback((next: ExploreFilters) => {
    setQuery(next.query);
    setPills((current) => (samePills(current, next) ? current : { ...next, query: '' }));
  }, []);
  const deferredPills = useDeferredValue(pills);
  const items = useMemo(() => visibleItems(data, deferredPills), [data, deferredPills]);
  const routeIds = useMemo(() => new Set(items.filter((item) => item.kind === 'route').map((item) => item.id)), [items]);
  const shownLines = useMemo<MapFeatureCollection>(
    () => ({ type: 'FeatureCollection', features: lines.features.filter((f) => routeIds.has(String(f.properties.trackId ?? ''))) }),
    [lines, routeIds],
  );
  const options = useMemo(() => filterOptions(data), [data]);
  const results = useMemo(() => resultList(data, filters), [data, filters]);
  const communityLegendRows = useMemo(
    () => (isCommunityMap ? buildCommunityMapLegendRows(data.objects, pills) : []),
    [data.objects, isCommunityMap, pills],
  );
  const communityPinChipRows = useMemo(
    () => (isCommunityMap ? communityPinChips(data.objects, pills) : []),
    [data.objects, isCommunityMap, pills],
  );
  const [legendStorageReady, setLegendStorageReady] = useState(false);

  const [pile, setPile] = useState<Member[] | null>(null);
  const [pileIndex, setPileIndex] = useState(0);
  const [mapFailed, setMapFailed] = useState(false);
  const [threeD, setThreeD] = useState(false);
  const [hint, setHint] = useState<'touch' | 'mouse' | null>(null);
  const hintTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [panelHeight, setPanelHeight] = useState(0);
  const [scrub, setScrub] = useState<RouteScrubPoint | null>(null);
  const [baseMode, setBaseMode] = useState<MapBaseMode>(() => {
    if (typeof window === 'undefined') return 'topo';
    if ((isCommunityMap || isProfileMap) && initialBasemap && isMapBaseMode(initialBasemap)) return initialBasemap;
    return loadMapBaseMode();
  });
  const [basemap, setBasemapState] = useState<BasemapId>(() => {
    if (isBackcountryMap) {
      if (typeof window === 'undefined') return 'backcountry';
      if (initialBasemap && isMapBaseMode(initialBasemap)) return 'backcountry';
      return 'backcountry';
    }
    if (isFishingMap) {
      if (typeof window === 'undefined') return 'fishing';
      if (initialBasemap && isMapBaseMode(initialBasemap)) return 'fishing';
      return 'fishing';
    }
    if (isCommunityMap) {
      if (typeof window === 'undefined') return 'topo';
      if (initialBasemap && isMapBaseMode(initialBasemap)) return initialBasemap;
      return loadMapBaseMode();
    }
    if (initialBasemap) {
      try {
        window.localStorage.setItem(BASEMAP_KEY, initialBasemap);
        window.localStorage.setItem(BASEMAP_CHOSEN_KEY, '1');
      } catch {
        /* private mode */
      }
      return initialBasemap;
    }
    return typeof window === 'undefined' ? DEFAULT_BASEMAP : savedBasemap();
  });
  const [fishingLegendEnabled, setFishingLegendEnabled] = useState<Set<MapLegendGroupId>>(
    () => defaultFishingLegendEnabled(),
  );
  const [fishingLegendCounts, setFishingLegendCounts] = useState<Record<string, number>>({});
  const fishingLegendRows = useMemo(
    () => (isFishingMap ? buildFishingMapLegendRows(fishingLegendCounts, fishingLegendEnabled) : []),
    [fishingLegendCounts, fishingLegendEnabled, isFishingMap],
  );
  const [backcountryLegendEnabled, setBackcountryLegendEnabled] = useState<Set<MapLegendGroupId>>(
    () => defaultBackcountryLegendEnabled(),
  );
  const [backcountryLegendCounts, setBackcountryLegendCounts] = useState<Record<string, number>>({});
  const backcountryLegendRows = useMemo(
    () => (isBackcountryMap ? buildBackcountryMapLegendRows(backcountryLegendCounts, backcountryLegendEnabled) : []),
    [backcountryLegendCounts, backcountryLegendEnabled, isBackcountryMap],
  );
  const fishingLegendGroups = useMemo(
    () => fishingLegendToggles(fishingLegendCounts, fishingLegendEnabled),
    [fishingLegendCounts, fishingLegendEnabled],
  );
  const backcountryLegendGroups = useMemo(
    () => backcountryLegendToggles(backcountryLegendCounts, backcountryLegendEnabled),
    [backcountryLegendCounts, backcountryLegendEnabled],
  );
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
  const requestPeek = useCallback(() => setSnap('peek'), []);
  const { layersOpen, legendOpen, setLayersOpen, setLegendOpen } = useMapOverlayPanels({
    mapId: mapProfile,
    phone: !isDesktop,
    sheetSnap: snap,
    onRequestPeek: requestPeek,
  });
  const [zoomMap, setZoomMap] = useState<MlMap | null>(null);
  const [mapZoom, setMapZoom] = useState(6.5);
  const mapRef = useRef<MlMap | null>(null);
  const [mapReady, setMapReady] = useState(false);
  const threeDRef = useRef(false);
  const replay = useMemo(() => new ReplayController(), []);
  const replayHandle = useRef<ReturnType<typeof bindRouteMapReplay> | null>(null);
  const [replayFraction, setReplayFraction] = useState<number | null>(null);
  const sheetSnapBeforeReplay = useRef<SnapName | null>(null);

  const subscribeReplay = useCallback((cb: () => void) => replay.subscribeState(cb), [replay]);
  const replayState = useSyncExternalStore(subscribeReplay, () => replay.getState(), () => replay.getState());

  const setBasemap = (next: BasemapId) => {
    setBasemapState(next);
    if (isMapBaseMode(next)) {
      setBaseMode(next);
      persistMapBaseMode(next);
    }
    try {
      window.localStorage.setItem(BASEMAP_KEY, next);
      window.localStorage.setItem(BASEMAP_CHOSEN_KEY, '1');
    } catch {
      /* private mode */
    }
  };

  const onPanelBasemapChange = (next: BasemapId) => {
    if (isCommunityMap || isProfileMap) {
      if (!isMapBaseMode(next)) return;
      setBaseMode(next);
      persistMapBaseMode(next);
      if (isProfileMap) return;
      setBasemapState(next);
      return;
    }
    const layerProfile = basemap === 'fishing' || basemap === 'backcountry';
    if (layerProfile && isMapBaseMode(next)) {
      setBaseMode(next);
      persistMapBaseMode(next);
      return;
    }
    setBasemap(next);
  };

  const panelBasemapOptions = GROUP_MAP_BASEMAPS;
  const panelActiveBasemap =
    isCommunityMap || isProfileMap || basemap === 'fishing' || basemap === 'backcountry' ? baseMode : basemap;
  const canvasBasemap = isCommunityMap
    ? baseMode
    : isFishingMap
      ? 'fishing'
      : isBackcountryMap
        ? 'backcountry'
        : basemap;

  const canvasItems = isProfileMap ? [] : items;
  const canvasShownLines = isProfileMap
    ? ({ type: 'FeatureCollection', features: [] } as MapFeatureCollection)
    : shownLines;

  const layersSections = useMemo(() => {
    if (isCommunityMap || isProfileMap) return [];
    if (basemap === 'fishing') {
      return groupedLegendSections(fishingLegendGroups);
    }
    if (basemap === 'backcountry') {
      return groupedLegendSections(backcountryLegendGroups);
    }
    return [];
  }, [basemap, backcountryLegendGroups, fishingLegendGroups, isCommunityMap, isProfileMap]);

  const layersFooter = basemap === 'fishing' && !isFishingMap ? (
    <div className="px-2 pb-1 pt-0.5 text-left">
      <FishingBasemapNote />
    </div>
  ) : basemap === 'backcountry' && !isBackcountryMap ? (
    <div className="px-2 pb-1 pt-0.5 text-left">
      <BackcountryBasemapNote />
    </div>
  ) : null;

  useEffect(() => {
    if (!isCommunityMap) return;
    // Saved state holds the legend rows and the pin chips under the ids the old legend used (see community-map-legend).
    const saved = resolveCommunityLegendFilters(data.objects);
    queueMicrotask(() => {
      if (saved) {
        setPills((current) => (samePills(current, emptyFilters) ? { ...saved, query: '' } : current));
      }
      setLegendStorageReady(true);
    });
  }, [data.objects, isCommunityMap]);

  useEffect(() => {
    if (!isCommunityMap || !legendStorageReady) return;
    saveMapLegendCheckedIds(COMMUNITY_MAP_LEGEND_ID, communityCheckedIds(data.objects, pills));
  }, [data.objects, isCommunityMap, legendStorageReady, pills]);

  useEffect(() => {
    if (!isFishingMap) return;
    const rows = defaultFishingMapLegendRows();
    const checked = resolveMapLegendCheckedIds(FISHING_MAP_LEGEND_ID, rows);
    const sameAsDefault =
      checked.size === rows.filter((row) => row.checked).length
      && rows.filter((row) => row.checked).every((row) => checked.has(row.id));
    const enabled = sameAsDefault
      ? defaultFishingLegendEnabled()
      : fishingLegendEnabledFromCheckedRowIds(rows, checked);
    queueMicrotask(() => {
      setFishingLegendEnabled(enabled);
      setLegendStorageReady(true);
    });
  }, [isFishingMap]);

  useEffect(() => {
    if (!isFishingMap || !legendStorageReady) return;
    const rows = buildFishingMapLegendRows(fishingLegendCounts, fishingLegendEnabled);
    const ids = rows.filter((row) => row.checked).map((row) => row.id);
    saveMapLegendCheckedIds(FISHING_MAP_LEGEND_ID, ids);
  }, [fishingLegendCounts, fishingLegendEnabled, isFishingMap, legendStorageReady]);

  useEffect(() => {
    if (!isBackcountryMap) return;
    const rows = defaultBackcountryMapLegendRows();
    // Saved state from before the two trail rows became one is migrated here.
    const checked = resolveBackcountryLegendCheckedIds(rows);
    const sameAsDefault =
      checked.size === rows.filter((row) => row.checked).length
      && rows.filter((row) => row.checked).every((row) => checked.has(row.id));
    const enabled = sameAsDefault
      ? defaultBackcountryLegendEnabled()
      : backcountryLegendEnabledFromCheckedRowIds(rows, checked);
    queueMicrotask(() => {
      setBackcountryLegendEnabled(enabled);
      setLegendStorageReady(true);
    });
  }, [isBackcountryMap]);

  useEffect(() => {
    if (!isBackcountryMap || !legendStorageReady) return;
    const rows = buildBackcountryMapLegendRows(backcountryLegendCounts, backcountryLegendEnabled);
    const ids = rows.filter((row) => row.checked).map((row) => row.id);
    saveMapLegendCheckedIds(BACKCOUNTRY_MAP_LEGEND_ID, ids);
  }, [backcountryLegendCounts, backcountryLegendEnabled, isBackcountryMap, legendStorageReady]);

  useEffect(() => () => {
    if (hintTimer.current) clearTimeout(hintTimer.current);
  }, []);

  useEffect(() => {
    threeDRef.current = threeD;
  }, [threeD]);

  useEffect(() => () => replay.dispose(), [replay]);

  const onExploreMap = useCallback((map: MlMap | null, ready: boolean) => {
    mapRef.current = map;
    setZoomMap(map);
    setMapReady(ready);
  }, []);

  const flyToHubItem = useCallback((item: MapHubSearchItem) => {
    if (!item.mapHref) return;
    try {
      const url = new URL(item.mapHref, window.location.origin);
      const lat = Number(url.searchParams.get('lat'));
      const lng = Number(url.searchParams.get('lng'));
      const zoom = Number(url.searchParams.get('zoom') ?? 12);
      if (!Number.isFinite(lat) || !Number.isFinite(lng)) return;
      mapRef.current?.flyTo({ center: [lng, lat], zoom: Number.isFinite(zoom) ? zoom : 12, essential: true });
      window.history.replaceState(window.history.state, '', `${url.pathname}${url.search}`);
    } catch {
      /* invalid href */
    }
  }, []);

  const fishingSearchFilter = useCallback(
    (item: MapHubSearchItem) => {
      if (item.group !== 'freshwater' && item.group !== 'saltwater') return false;
      return fishingHubSearchGroupAllowed(fishingLegendEnabled, item.group);
    },
    [fishingLegendEnabled],
  );

  const backcountrySearchFilter = useCallback(
    (item: MapHubSearchItem) => {
      if (
        item.group !== 'backcountry_trails'
        && item.group !== 'backcountry_land'
        && item.group !== 'backcountry_sites'
      ) {
        return false;
      }
      return backcountryHubSearchGroupAllowed(backcountryLegendEnabled, item.group);
    },
    [backcountryLegendEnabled],
  );

  const changeThreeD = (next: boolean) => {
    threeDRef.current = next;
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
  // Tilting by hand turns 3D on, with no how-to hint: they clearly know how.
  const onThreeDGesture = useCallback(() => {
    threeDRef.current = true;
    setThreeD(true);
  }, []);

  // Any new selection (or a tap on empty map) closes the pile. On a phone, choosing something raises the sheet,
  // except a photo, whose card opens on the map itself.
  const stopReplay = useCallback(() => {
    replay.hide();
    setReplayFraction(null);
    if (sheetSnapBeforeReplay.current) {
      setSnap(sheetSnapBeforeReplay.current);
      sheetSnapBeforeReplay.current = null;
    }
  }, [replay]);

  const select = useCallback((next: Selection | null) => {
    if (replay.getState().visible || replay.getState().playing) stopReplay();
    setPile(null);
    setScrub(null);
    setReplayFraction(null);
    setSelection(next);
    if (next) setSnap(next.kind === 'photo' ? 'peek' : 'half');
  }, [replay, stopReplay]);

  const startMapReplay = useCallback(() => {
    enableReplayThreeD(setThreeD, threeDRef);
    if (!isDesktop) {
      sheetSnapBeforeReplay.current = snap;
      setSnap('peek');
    }
    replay.play();
  }, [isDesktop, replay, snap]);

  const openPile = useCallback((members: Member[]) => {
    setSelection(null);
    setSnap('peek');
    setPileIndex(0);
    setPile(members);
  }, []);

  const lowerSheet = useCallback(() => setSnap('peek'), []);
  const raiseSheetForSearch = useCallback(() => setSnap((current) => (current === 'peek' ? 'half' : current)), []);
  const onScrub = useCallback((point: RouteScrubPoint | null) => setScrub(point), []);

  // Keep the address bar pointing at whatever is open, so the link can be shared.
  useEffect(() => {
    const url = new URL(window.location.href);
    for (const key of ['track', 'photo', 'pin', 'post']) url.searchParams.delete(key);
    if (selection) url.searchParams.set(selection.kind === 'route' ? 'track' : selection.kind, selection.id);
    window.history.replaceState(window.history.state, '', url);
  }, [selection]);

  const pickResult = useCallback((item: MapItem) => select({ kind: item.kind, id: item.id, fly: true }), [select]);

  const visibleKeys = useMemo(() => new Set(items.map(itemKey)), [items]);
  const card = selection && visibleKeys.has(itemKey(selection)) ? selection : null;
  const cardItem = findItem(data, card);
  const total = data.items.length;
  const routeCoords = cardItem?.kind === 'route' ? data.lines.get(cardItem.id) ?? null : null;
  const canFlyover = Boolean(routeCoords && routeCoords.length >= 2);
  const replayActive = replayState.visible || replayState.playing;

  useEffect(() => {
    if (!canFlyover || !routeCoords) {
      replay.load(null);
      return;
    }
    const activity = cardItem?.activity ?? 'other';
    const track = routeReplayTrack(routeCoords, routeReplayActivity(activity));
    replay.load(track);
    return () => {
      replay.load(null);
    };
  }, [canFlyover, cardItem?.activity, cardItem?.id, replay, routeCoords]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !canFlyover || !mapReady || cardItem?.kind !== 'route') {
      replayHandle.current?.dispose();
      replayHandle.current = null;
      return;
    }
    replayHandle.current?.dispose();
    replayHandle.current = bindRouteMapReplay({
      map,
      mapReady,
      replay,
      routeColor: cardItem.color,
      threeDRef,
      enabled: true,
    });
    return () => {
      replayHandle.current?.dispose();
      replayHandle.current = null;
    };
  }, [canFlyover, cardItem?.color, cardItem?.id, cardItem?.kind, mapReady, replay, routeCoords]);

  useEffect(() => {
    if (!replayState.visible && !replayState.playing) return;
    return replay.subscribeFrames((frame) => {
      setReplayFraction(frame.fraction);
    });
  }, [replay, replayState.playing, replayState.visible]);

  useEffect(() => {
    if (!replayState.visible && !replayState.playing && sheetSnapBeforeReplay.current) {
      setSnap(sheetSnapBeforeReplay.current);
      sheetSnapBeforeReplay.current = null;
    }
  }, [replayState.playing, replayState.visible]);

  const details = cardItem ? (
    <DetailsPanel
      key={itemKey(cardItem)}
      item={cardItem}
      coords={cardItem.kind === 'route' ? data.lines.get(cardItem.id) ?? null : null}
      linked={cardItem.kind === 'route' ? linkedPhotosForRoute(data, cardItem.id).filter((photo) => visibleKeys.has(itemKey(photo))) : []}
      nearby={cardItem.kind === 'route' ? nearbyPhotosForRoute(data, cardItem.id).filter((photo) => visibleKeys.has(itemKey(photo))) : []}
      onOpenItem={(photo) => select({ kind: photo.kind, id: photo.id, fly: true })}
      onBack={() => select(null)}
      onScrub={onScrub}
      canFlyover={canFlyover && !replayActive}
      onFlyover={startMapReplay}
      followFraction={replayActive ? replayFraction : null}
    />
  ) : null;

  const pileResults = useMemo(() => {
    if (!pile || pile.length < 2) return null;
    return pile.map((member) => findItem(data, member)).filter((item): item is MapItem => Boolean(item));
  }, [pile, data]);
  const current = pile?.[pileIndex] ?? null;

  const listBody = pileResults && pileResults.length > 1 ? (
    <>
      <PanelHeading
        action={(
          <button type="button" onClick={() => select(null)} className="text-caption font-bold text-ink-2 underline underline-offset-2">
            Show all
          </button>
        )}
      >
        Stacked here
      </PanelHeading>
      <ResultsList
        results={pileResults}
        total={pileResults.length}
        onPick={pickResult}
        countLabel={`${pileIndex + 1} of ${pileResults.length}`}
        activeKey={current ? itemKey(current) : undefined}
      />
    </>
  ) : (
    <>
      <FilterPills state={filters} options={options} onChange={setFilters} />
      <ResultsList results={results} total={total} onPick={pickResult} />
    </>
  );

  const scrubOnMap = scrub && cardItem ? { lng: scrub.lng, lat: scrub.lat, color: cardItem.color } : null;

  const phone = !isDesktop;

  const profileSearch = (profile: 'fishing' | 'backcountry') => (
    <MapProfileHubSearch
      slice={profile}
      groups={profile === 'fishing' ? FISHING_MAP_SEARCH_GROUPS : BACKCOUNTRY_MAP_SEARCH_GROUPS}
      filterItem={profile === 'fishing' ? fishingSearchFilter : backcountrySearchFilter}
      placeholder={profile === 'fishing' ? 'Search lakes, rivers, coastal waters…' : 'Search shelters, trailheads, trails…'}
      label={profile === 'fishing' ? 'Search fishing waters' : 'Search backcountry'}
      emptyStateHint={
        profile === 'fishing'
          ? 'Search fishing waters and access by name.'
          : 'Search lean-tos, trailheads, trails, and public land by name.'
      }
      onFlyTo={flyToHubItem}
      onPicked={phone ? lowerSheet : undefined}
    />
  );

  const showFishingNotices = isFishingMap || basemap === 'fishing';
  const showBackcountryNotices = isBackcountryMap || basemap === 'backcountry';
  const notices = mapFailed ? null : (
    <>
      {!isProfileMap && total === 0 ? <MapNotice>Nothing on the map yet.</MapNotice> : null}
      {!isProfileMap && total > 0 && items.length === 0 ? <MapNotice>Nothing matches your filters.</MapNotice> : null}
      {basemap === 'fishing' && !isFishingMap ? (
        <MapNotice className="hidden max-h-[min(40vh,14rem)] overflow-y-auto md:block">
          <FishingBasemapNote />
        </MapNotice>
      ) : null}
      {basemap === 'backcountry' && !isBackcountryMap ? (
        <MapNotice>
          <BackcountryBasemapNote />
        </MapNotice>
      ) : null}
      {showFishingNotices ? (
        mapZoom < FISHING_LINE_MIN_ZOOM ? (
          mapReady ? (
            <MapNotice autoHide>
              {mapZoom < FISHING_POINT_MIN_ZOOM
                ? 'Zoom in for NY / VT / NH access sites.'
                : `Zoom in to level ${FISHING_LINE_MIN_ZOOM}+ for regulation lines and stocked waters.`}
            </MapNotice>
          ) : null
        ) : isFishingMap ? null : (
          <MapNotice>Layer toggles and counts are in the stack icon.</MapNotice>
        )
      ) : null}
      {showBackcountryNotices ? (
        mapZoom < BACKCOUNTRY_ZOOM_HINT_TRAILS ? (
          mapReady ? (
            <MapNotice autoHide>
              {mapZoom < BACKCOUNTRY_POINT_MIN_ZOOM
                ? 'Zoom in to see trail sites and open land.'
                : `Zoom in to level ${BACKCOUNTRY_ZOOM_HINT_TRAILS}+ for hiking trails.`}
            </MapNotice>
          ) : null
        ) : isBackcountryMap ? null : (
          <MapNotice>Layer toggles and counts are in the stack icon.</MapNotice>
        )
      ) : null}
      {hint ? (
        <MapNotice tone="dark" autoHide>
          {hint === 'touch'
            ? 'Drag with two fingers up or down to tilt, twist to rotate, pinch to zoom.'
            : 'Right-click and drag (or Ctrl + drag) to tilt and rotate. Scroll to zoom.'}
        </MapNotice>
      ) : null}
    </>
  );

  const controls = mapFailed ? null : (
    <>
      <MapZoomControls map={zoomMap} />
      <MapLayersButton open={layersOpen} onOpenChange={setLayersOpen} />
      <MapThreeDButton on={threeD} onToggle={() => changeThreeD(!threeD)} />
    </>
  );

  const layersPanel = !mapFailed && layersOpen ? (
    <MapLayersPanelCard
      onOpenChange={setLayersOpen}
      basemap={panelActiveBasemap}
      onBasemapChange={onPanelBasemapChange}
      basemapOptions={panelBasemapOptions}
      sections={layersSections}
      onLegendToggle={(id) => {
        if (basemap === 'fishing' && !isFishingMap) {
          setFishingLegendEnabled((current) => toggleFishingLegend(current, id));
          return;
        }
        if (basemap === 'backcountry' && !isBackcountryMap) {
          setBackcountryLegendEnabled((current) => toggleBackcountryLegend(current, id));
        }
      }}
      footer={layersFooter}
    />
  ) : null;

  const legend = mapFailed ? null : isCommunityMap && (communityLegendRows.length > 0 || communityPinChipRows.length > 0) ? (
    <>
      {communityLegendRows.length > 0 ? (
        <MapLegend
          rows={communityLegendRows}
          title="Legend"
          ariaLabel="Community map legend"
          open={legendOpen}
          onOpenChange={setLegendOpen}
          onToggle={(id) => {
            setPills((current) => toggleCommunityLegendFilter({ ...current, query: '' }, id));
          }}
        />
      ) : null}
      {communityPinChipRows.length > 0 ? (
        <PinKindChips
          chips={communityPinChipRows}
          filtered={!samePills(pills, emptyFilters)}
          onToggle={(id) => {
            setPills((current) => toggleCommunityLegendFilter({ ...current, query: '' }, id));
          }}
          onClear={() => setPills(emptyFilters)}
        />
      ) : null}
    </>
  ) : isFishingMap && fishingLegendRows.length > 0 ? (
    <MapLegend
      rows={fishingLegendRows}
      groups={FISHING_MAP_LEGEND_GROUP_SPECS}
      title="Legend"
      ariaLabel="Fishing map legend"
      notes={<FishingBasemapNote />}
      open={legendOpen}
      onOpenChange={setLegendOpen}
      onToggle={(id) => {
        setFishingLegendEnabled((current) => toggleFishingLegend(current, id as MapLegendGroupId));
      }}
    />
  ) : isBackcountryMap && backcountryLegendRows.length > 0 ? (
    <MapLegend
      rows={backcountryLegendRows}
      groups={BACKCOUNTRY_MAP_LEGEND_GROUP_SPECS}
      title="Legend"
      ariaLabel="Backcountry map legend"
      notes={<BackcountryBasemapNote />}
      open={legendOpen}
      onOpenChange={setLegendOpen}
      onToggle={(id) => {
        setBackcountryLegendEnabled((current) => toggleBackcountryLegend(current, id as MapLegendGroupId));
      }}
    />
  ) : null;

  const dock = (
    <>
      {canFlyover && replayActive ? (
        <div className="w-full max-w-xl rounded-panel shadow-panel ring-1 ring-ink/10">
          <ReplayControls replay={replay} onPlay={startMapReplay} onStop={stopReplay} />
        </div>
      ) : null}
      {pile && pile.length > 1 && !card ? (
        <PileStrip
          data={data}
          members={pile}
          index={pileIndex}
          onIndexChange={setPileIndex}
          onOpen={(member) => select({ ...member, fly: true })}
          onClose={() => select(null)}
        />
      ) : null}
    </>
  );
  const hasDock = Boolean((canFlyover && replayActive) || (pile && pile.length > 1 && !card));

  const sheet = isFishingMap || isBackcountryMap ? (
    <MapSheet snap={snap} onSnapChange={setSnap} onHeightChange={setPanelHeight} header={null}>
      <div className="flex h-full min-h-0 flex-col px-2 pb-2 pt-1">
        {profileSearch(isFishingMap ? 'fishing' : 'backcountry')}
      </div>
    </MapSheet>
  ) : (
    <MapSheet
      snap={snap}
      onSnapChange={setSnap}
      onHeightChange={setPanelHeight}
      header={<SearchBar state={filters} onChange={setFilters} onFocus={raiseSheetForSearch} />}
    >
      {details ?? listBody}
    </MapSheet>
  );

  const mapNode = mapFailed ? (
    <div className="flex h-full flex-col items-center justify-center p-6 text-center">
      <p className="text-meta font-bold text-ink">Map unavailable</p>
      <p className="mt-2 max-w-md text-meta text-ink-2">
        This browser cannot use WebGL2, so the interactive map did not start. Try another browser or turn on
        hardware acceleration. The list still works.
      </p>
    </div>
  ) : (
    <ExploreCanvas
      data={data}
      items={canvasItems}
      lines={canvasShownLines}
      selection={card}
      highlight={current}
      onSelect={select}
      onPile={openPile}
      pile={pile}
      basemap={canvasBasemap}
      baseMode={baseMode}
      initialView={mapViewQuery}
      fishingPlaces={fishingPlaces}
      fishingParking={fishingParking}
      threeD={threeD}
      onThreeDGesture={onThreeDGesture}
      onUserPan={lowerSheet}
      onMapError={() => setMapFailed(true)}
      onMapZoom={setMapZoom}
      bottomInset={!isDesktop && card && card.kind !== 'photo' ? (replayActive ? 0 : panelHeight) : 0}
      scrub={replayActive ? null : scrubOnMap}
      onMap={onExploreMap}
      replayActive={replayActive}
      fishingLegendEnabled={fishingLegendEnabled}
      backcountryLegendEnabled={backcountryLegendEnabled}
      onFishingLegendCounts={setFishingLegendCounts}
      onBackcountryLegendCounts={setBackcountryLegendCounts}
    />
  );

  return (
    <div
      className="hub relative flex h-full w-full overflow-hidden overscroll-none bg-surface-gray"
      data-strip={pile && pile.length > 1 && !card ? 'true' : 'false'}
    >
      {isDesktop ? (
        isProfileMap ? (
          <aside
            aria-label={isFishingMap ? 'Fishing map search' : 'Backcountry map search'}
            className="map-sidebar flex h-full shrink-0 flex-col overflow-hidden border-r border-hairline bg-surface px-2 py-3"
          >
            {profileSearch(isFishingMap ? 'fishing' : 'backcountry')}
          </aside>
        ) : (
          <aside aria-label="Map search and results" className="map-sidebar flex h-full shrink-0 flex-col overflow-hidden border-r border-hairline bg-surface">
            {cardItem ? null : (
              <div className="flex shrink-0 items-center gap-2 px-4 py-3">
                <SearchBar state={filters} onChange={setFilters} />
              </div>
            )}
            {details ?? listBody}
          </aside>
        )
      ) : null}

      <div className="min-h-0 min-w-0 flex-1">
        <MapOverlayLayout
          phone={phone}
          map={mapNode}
          notices={notices}
          controls={controls}
          layersPanel={layersPanel}
          legend={legend}
          dock={hasDock ? dock : null}
          sheet={sheet}
          sheetHeight={panelHeight}
          sheetSnap={snap}
        />
      </div>
    </div>
  );
}
