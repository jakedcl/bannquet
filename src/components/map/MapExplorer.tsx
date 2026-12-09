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
import { MAP_GROUPS } from '@/lib/activities';
import { GROUP_MAP_BASEMAPS, normalizeBasemap, type BasemapId } from '@/lib/map';
import { PIN_DOT_FILL } from '@/lib/map-pin-dot';
import { mapViewFromSearchParams } from '@/lib/map-view';
import type { FishingMapPlace } from '@/lib/fishing/map-places';
import type { ParkingArea } from '@/lib/fishing/pfr';
import {
  BACKCOUNTRY_LEGEND_GROUPS,
  defaultBackcountryLegendEnabled,
  toggleBackcountryLegend,
} from '@/lib/map-layers/backcountry-legend-controls';
import {
  BACKCOUNTRY_LEGEND_ENTRIES,
  BACKCOUNTRY_POINT_MIN_ZOOM,
  BACKCOUNTRY_ZOOM_HINT_TRAILS,
  type BackcountryLegendEntry,
} from '@/lib/map-layers/backcountry-meta';
import {
  defaultFishingLegendEnabled,
  FISHING_LEGEND_UI_ENTRIES,
  toggleFishingLegend,
} from '@/lib/map-layers/fishing-legend-controls';
import { FISHING_LEGEND_GROUPS } from '@/lib/map-layers/fishing-meta';
import {
  FISHING_LINE_MIN_ZOOM,
  FISHING_POINT_MIN_ZOOM,
} from '@/lib/map-layers/fishing';
import type { MapLegendGroupId } from '@/lib/map-object/types';
import {
  groupedLegendSections,
} from '@/lib/maps/layers-panel';
import {
  isMapBaseMode,
  loadMapBaseMode,
  persistMapBaseMode,
  type MapBaseMode,
} from '@/lib/maps/map-base-mode';
import { MapLayersPanel } from './MapLayersPanel';
import { MapLegend, type MapLegendRow } from './MapLegend';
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
} from '@/lib/map-explore';
import { communityLegendGroupsFromFilters } from '@/lib/map-object/legend';
import {
  exploreFiltersFromLegendEnabled,
  legendEnabledFromExploreFilters,
  toggleCommunityLegendFilter,
} from '@/lib/map-object/legend-filters';
import { loadMapLegendCheckedIds, saveMapLegendCheckedIds } from '@/lib/maps/map-legend';
import type { MapLegendSwatch } from '@/lib/maps/map-legend';
import type { MapFeatureCollection } from '@/lib/posts';
import type { RouteScrubPoint } from '@/lib/route-elevation';
import type { SnapName } from '@/lib/sheet-snap';
import { useMediaQuery } from '@/lib/use-media-query';
import { DetailsPanel, FilterPills, PanelHeading, ResultsList, SearchBar } from './ExplorePanel';
import { MapSheet } from './MapSheet';
import { PileStrip } from './PileStrip';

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
  fishingPlaces,
  fishingParking,
}: {
  points: MapFeatureCollection;
  lines: MapFeatureCollection;
  initialSelection: Selection | null;
  initialBasemap?: BasemapId | null;
  fishingPlaces: FishingMapPlace[];
  fishingParking: ParkingArea[];
}) {
  const data = useMemo(() => exploreData(points, lines), [points, lines]);
  const isDesktop = useMediaQuery('(min-width: 768px)', true);
  const [selection, setSelection] = useState<Selection | null>(
    initialSelection && findItem(data, initialSelection) ? initialSelection : null,
  );
  const [snap, setSnap] = useState<SnapName>(initialSelection ? 'half' : 'peek');
  // Pills and search text are kept apart so typing never redraws the map.
  const [pills, setPills] = useState<ExploreFilters>(() => {
    const defaults = emptyFilters;
    if (typeof window === 'undefined' || initialBasemap === 'fishing' || initialBasemap === 'backcountry') {
      return defaults;
    }
    const defaultIds = legendEnabledFromExploreFilters(defaults);
    const savedIds = loadMapLegendCheckedIds('community', defaultIds);
    return exploreFiltersFromLegendEnabled(savedIds);
  });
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
  const communityLegend = useMemo(
    () => communityLegendGroupsFromFilters(data.objects, pills),
    [data.objects, pills],
  );

  const [pile, setPile] = useState<Member[] | null>(null);
  const [pileIndex, setPileIndex] = useState(0);
  const [mapFailed, setMapFailed] = useState(false);
  const [threeD, setThreeD] = useState(false);
  const [hint, setHint] = useState<'touch' | 'mouse' | null>(null);
  const hintTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [panelHeight, setPanelHeight] = useState(0);
  const [scrub, setScrub] = useState<RouteScrubPoint | null>(null);
  const [baseMode, setBaseMode] = useState<MapBaseMode>(() =>
    typeof window === 'undefined' ? 'topo' : loadMapBaseMode(),
  );
  const [basemap, setBasemapState] = useState<BasemapId>(() => {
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
    () => new Set(loadMapLegendCheckedIds('fishing', [...defaultFishingLegendEnabled()])),
  );
  const [fishingLegendCounts, setFishingLegendCounts] = useState<Record<string, number>>({});
  const [backcountryLegendEnabled, setBackcountryLegendEnabled] = useState<Set<MapLegendGroupId>>(
    () => new Set(loadMapLegendCheckedIds('backcountry', [...defaultBackcountryLegendEnabled()])),
  );
  const [backcountryLegendCounts, setBackcountryLegendCounts] = useState<Record<string, number>>({});
  const mapViewQuery = useMemo(() => {
    if (typeof window === 'undefined') return null;
    try {
      return mapViewFromSearchParams(new URL(window.location.href).searchParams);
    } catch {
      return null;
    }
  }, []);
  const [layersOpen, setLayersOpen] = useState(false);
  const [mapZoom, setMapZoom] = useState(6.5);
  const controlsRef = useRef<HTMLDivElement | null>(null);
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
    const layerProfile = basemap === 'fishing' || basemap === 'backcountry';
    if (layerProfile && isMapBaseMode(next)) {
      setBaseMode(next);
      persistMapBaseMode(next);
      return;
    }
    setBasemap(next);
  };

  const panelBasemapOptions = GROUP_MAP_BASEMAPS;
  const panelActiveBasemap = basemap === 'fishing' || basemap === 'backcountry' ? baseMode : isMapBaseMode(basemap) ? basemap : baseMode;

  useEffect(() => {
    if (basemap === 'fishing') {
      saveMapLegendCheckedIds('fishing', [...fishingLegendEnabled]);
      return;
    }
    if (basemap === 'backcountry') {
      saveMapLegendCheckedIds('backcountry', [...backcountryLegendEnabled]);
      return;
    }
    saveMapLegendCheckedIds('community', legendEnabledFromExploreFilters(pills));
  }, [basemap, fishingLegendEnabled, backcountryLegendEnabled, pills]);

  const communityLegendRows = useMemo<MapLegendRow[]>(() => {
    const swatchFor = (id: string): MapLegendSwatch => {
      if (id === 'photos') return { kind: 'dot', color: 'var(--color-accent)', ring: true };
      if (id === 'routes') return { kind: 'line', color: MAP_GROUPS.foot.color };
      if (id === 'route-group:foot') return { kind: 'line', color: MAP_GROUPS.foot.color };
      if (id === 'route-group:bike') return { kind: 'line', color: MAP_GROUPS.bike.color };
      if (id === 'route-group:snow') return { kind: 'line', color: MAP_GROUPS.snow.color };
      return { kind: 'dot', color: PIN_DOT_FILL };
    };
    return communityLegend.map((toggle) => ({
      id: toggle.id,
      label: toggle.label,
      swatch: swatchFor(toggle.id),
      count: toggle.count,
      checked: toggle.enabled,
    }));
  }, [communityLegend]);

  const fishingLegendGroupsSpec = useMemo(
    () =>
      FISHING_LEGEND_GROUPS.map((group) => ({
        id: group.id,
        label: group.label,
        defaultOpen: group.id === 'conditions' || group.id === 'access' || group.id === 'lakes',
      })),
    [],
  );

  const fishingLegendRows = useMemo<MapLegendRow[]>(() => {
    const swatchFor = (entry: (typeof FISHING_LEGEND_UI_ENTRIES)[number]): MapLegendSwatch => {
      if (entry.variant === 'fill') return { kind: 'fill', color: entry.color };
      if (entry.variant === 'line') return { kind: 'line', color: entry.color, dashed: true };
      if (entry.variant === 'ring') return { kind: 'dot', color: entry.color, ring: true };
      if (entry.variant === 'depth') return { kind: 'gradient', stops: [entry.color, 'transparent'] };
      return { kind: 'dot', color: entry.color };
    };
    return FISHING_LEGEND_UI_ENTRIES.map((entry) => {
      const count = fishingLegendCounts[entry.id] ?? 0;
      const groupId = `group:${entry.group}` as MapLegendGroupId;
      return {
        id: entry.id,
        label: entry.label,
        group: entry.group,
        swatch: swatchFor(entry),
        count: count > 0 ? count : undefined,
        checked: fishingLegendEnabled.has(entry.id) && fishingLegendEnabled.has(groupId),
      };
    });
  }, [fishingLegendCounts, fishingLegendEnabled]);

  const backcountryLegendRows = useMemo<MapLegendRow[]>(() => {
    const swatchFor = (entry: BackcountryLegendEntry): MapLegendSwatch => {
      if (entry.variant === 'fill') return { kind: 'fill', color: entry.color };
      if (entry.variant === 'line') return { kind: 'line', color: entry.color, dashed: true };
      return { kind: 'dot', color: entry.color };
    };
    return BACKCOUNTRY_LEGEND_ENTRIES.map((entry) => {
      const group = BACKCOUNTRY_LEGEND_GROUPS.find((g) => g.entryIds.includes(entry.id));
      const groupId = group ? (`group:${group.id}` as MapLegendGroupId) : undefined;
      const count = backcountryLegendCounts[entry.id] ?? 0;
      return {
        id: entry.id,
        label: entry.label,
        group: group?.id,
        swatch: swatchFor(entry),
        count: count > 0 ? count : undefined,
        checked: backcountryLegendEnabled.has(entry.id) && (groupId ? backcountryLegendEnabled.has(groupId) : true),
      };
    });
  }, [backcountryLegendCounts, backcountryLegendEnabled]);

  const backcountryLegendGroupsSpec = useMemo(
    () => BACKCOUNTRY_LEGEND_GROUPS.map((g) => ({ id: g.id, label: g.label })),
    [],
  );

  const layersSections: ReturnType<typeof groupedLegendSections> = [];

  const layersFooter = null;

  useEffect(() => () => {
    if (hintTimer.current) clearTimeout(hintTimer.current);
  }, []);

  useEffect(() => {
    threeDRef.current = threeD;
  }, [threeD]);

  useEffect(() => () => replay.dispose(), [replay]);

  const onExploreMap = useCallback((map: MlMap | null, ready: boolean) => {
    mapRef.current = map;
    setMapReady(ready);
  }, []);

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
    hintTimer.current = setTimeout(() => setHint(null), 5000);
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

  return (
    <div
      className="hub relative flex h-full w-full overflow-hidden overscroll-none bg-surface-gray"
      data-strip={pile && pile.length > 1 && !card ? 'true' : 'false'}
    >
      {isDesktop ? (
        <aside aria-label="Map search and results" className="relative z-20 flex h-full w-[360px] shrink-0 flex-col overflow-hidden border-r border-hairline bg-surface">
          {cardItem ? null : (
            <div className="flex shrink-0 items-center gap-2 px-4 py-3">
              <SearchBar state={filters} onChange={setFilters} />
            </div>
          )}
          {details ?? listBody}
        </aside>
      ) : null}

      <div className="relative min-h-0 min-w-0 flex-1">
        {mapFailed ? (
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
            items={items}
            lines={shownLines}
            selection={card}
            highlight={current}
            onSelect={select}
            onPile={openPile}
            pile={pile}
            basemap={basemap}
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
        )}

        {canFlyover && replayActive ? (
          <div
            className="pointer-events-none absolute inset-x-0 z-20 flex justify-center px-2"
            style={{
              bottom: isDesktop
                ? '0.75rem'
                : `calc(env(safe-area-inset-bottom) + ${replayActive ? 8 : Math.max(panelHeight, 0) + 8}px)`,
            }}
          >
            <div className="pointer-events-auto w-full max-w-xl rounded-panel shadow-panel ring-1 ring-ink/10">
              <ReplayControls replay={replay} onPlay={startMapReplay} onStop={stopReplay} />
            </div>
          </div>
        ) : null}

        {mapFailed ? null : (
          <MapLayersPanel
            open={layersOpen}
            onOpenChange={setLayersOpen}
            anchorRef={controlsRef}
            basemap={panelActiveBasemap}
            onBasemapChange={onPanelBasemapChange}
            basemapOptions={panelBasemapOptions}
            sections={layersSections}
            onLegendToggle={(id) => {
              if (basemap === 'fishing') {
                setFishingLegendEnabled((current) => toggleFishingLegend(current, id));
                return;
              }
              if (basemap === 'backcountry') {
                setBackcountryLegendEnabled((current) => toggleBackcountryLegend(current, id));
                return;
              }
              setPills((current) => toggleCommunityLegendFilter({ ...current, query: '' }, id));
            }}
            footer={layersFooter}
            trailingControls={(
              <button
                type="button"
                aria-pressed={threeD}
                aria-label={threeD ? 'Switch to flat map' : 'Switch to 3D terrain'}
                onClick={() => changeThreeD(!threeD)}
                className={`btn ui-press flex h-11 w-11 items-center justify-center !p-0 text-sm font-bold ${threeD ? 'btn-green' : 'text-ink'}`}
              >
                3D
              </button>
            )}
          />
        )}

        {!mapFailed && (total === 0 || (total > 0 && items.length === 0)) ? (
          <div className="pointer-events-none absolute left-3 top-3 z-10 flex max-w-[min(calc(100%-7rem),18.5rem)] flex-col gap-1.5 md:max-w-sm">
            {total === 0 ? (
              <p className="rounded-full bg-surface/90 px-3 py-1.5 text-caption text-ink-2 shadow-panel">
                Nothing on the map yet.
              </p>
            ) : null}
            {total > 0 && items.length === 0 ? (
              <p className="rounded-full bg-surface/90 px-3 py-1.5 text-caption text-ink-2 shadow-panel">
                Nothing matches your filters.
              </p>
            ) : null}
          </div>
        ) : null}

        {!mapFailed && basemap !== 'fishing' && basemap !== 'backcountry' && communityLegendRows.length > 0 ? (
          <div
            className="pointer-events-none absolute left-3 z-10"
            style={{
              bottom: isDesktop
                ? '2.75rem'
                : `calc(env(safe-area-inset-bottom) + ${Math.max(panelHeight, 0) + 52}px)`,
            }}
          >
            <MapLegend
              rows={communityLegendRows}
              onToggle={(id) => setPills((current) => toggleCommunityLegendFilter({ ...current, query: '' }, id))}
              title="On the map"
              ariaLabel="Community map legend"
            />
          </div>
        ) : null}

        {!mapFailed && basemap === 'fishing' ? (
          <div
            className="pointer-events-none absolute left-3 z-10 flex flex-col gap-1.5"
            style={{
              bottom: isDesktop
                ? '2.75rem'
                : `calc(env(safe-area-inset-bottom) + ${Math.max(panelHeight, 0) + 52}px)`,
            }}
          >
            {mapZoom < FISHING_LINE_MIN_ZOOM ? (
              <p
                role="status"
                className="ui-panel max-w-[14rem] rounded-panel bg-surface/90 px-2 py-1.5 text-caption leading-snug text-ink-2 shadow-panel"
              >
                {mapZoom < FISHING_POINT_MIN_ZOOM
                  ? 'Zoom in for NY / VT / NH access sites.'
                  : `Zoom in to level ${FISHING_LINE_MIN_ZOOM}+ for regulation lines and stocked waters.`}
              </p>
            ) : null}
            <MapLegend
              rows={fishingLegendRows}
              groups={fishingLegendGroupsSpec}
              onToggle={(id) => setFishingLegendEnabled((current) => toggleFishingLegend(current, id))}
              title="Fishing"
              notes={<FishingBasemapNote />}
              ariaLabel="Fishing map legend"
            />
          </div>
        ) : null}

        {!mapFailed && basemap === 'backcountry' ? (
          <div
            className="pointer-events-none absolute left-3 z-10 flex max-w-[12.5rem] flex-col gap-1.5"
            style={{
              bottom: isDesktop
                ? '2.75rem'
                : `calc(env(safe-area-inset-bottom) + ${Math.max(panelHeight, 0) + 52}px)`,
            }}
          >
            {mapZoom < BACKCOUNTRY_ZOOM_HINT_TRAILS ? (
              <p
                role="status"
                className="ui-panel rounded-panel bg-surface/90 px-2 py-1.5 text-caption leading-snug text-ink-2 shadow-panel"
              >
                {mapZoom < BACKCOUNTRY_POINT_MIN_ZOOM
                  ? 'Zoom in to see trail sites and open land.'
                  : `Zoom in to level ${BACKCOUNTRY_ZOOM_HINT_TRAILS}+ for hiking trails.`}
              </p>
            ) : null}
            <MapLegend
              rows={backcountryLegendRows}
              groups={backcountryLegendGroupsSpec}
              onToggle={(id) => setBackcountryLegendEnabled((current) => toggleBackcountryLegend(current, id))}
              title="Backcountry"
              notes={<BackcountryBasemapNote />}
              ariaLabel="Backcountry map legend"
            />
          </div>
        ) : null}

        {hint ? (
          <div role="status" className="explore-hint pointer-events-none absolute inset-x-0 bottom-[calc(108px+env(safe-area-inset-bottom))] z-10 flex justify-center px-14 md:bottom-16">
            <p className="max-w-[340px] rounded-panel bg-ink/85 px-4 py-2.5 text-center text-caption text-on-dark shadow-panel backdrop-blur-md">
              {hint === 'touch'
                ? 'Drag with two fingers up or down to tilt, twist to rotate, pinch to zoom.'
                : 'Right-click and drag (or Ctrl + drag) to tilt and rotate. Scroll to zoom.'}
            </p>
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
            bottomOffset={isDesktop ? 0 : panelHeight}
          />
        ) : null}
      </div>

      {isDesktop ? null : (
        <MapSheet
          snap={snap}
          onSnapChange={setSnap}
          onHeightChange={setPanelHeight}
          header={<SearchBar state={filters} onChange={setFilters} onFocus={raiseSheetForSearch} />}
        >
          {details ?? listBody}
        </MapSheet>
      )}
    </div>
  );
}
