'use client';

import { useCallback, useDeferredValue, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { ReplayControls } from '@/components/routes/ReplayControls';
import { bindRouteMapReplay } from '@/components/map/routeMapReplay';
import { routeReplayActivity } from '@/lib/route-replay/activity';
import { enableReplayThreeD } from '@/lib/route-replay/replay-three-d';
import { ReplayController } from '@/lib/route-replay/replay-controller';
import { routeReplayTrack } from '@/lib/route-replay/replay-track';
import { GROUP_MAP_BASEMAPS, type BasemapId } from '@/lib/maps/map';
import type { MapView } from '@/lib/maps/map-view';
import {
  buildCommunityMapLegendRows,
  COMMUNITY_MAP_LEGEND_ID,
  communityCheckedIds,
  communityExploreFiltersFromCheckedIds,
  communityPinChips,
  resolveCommunityLegendFilters,
} from '@/lib/maps/community-map-legend';
import { legendValidIdsForMap, readMapLayersOverride } from '@/lib/maps/map-layers-url';
import { saveMapLegendCheckedIds } from '@/lib/maps/map-legend';
import { trackMapLayerToggle } from '@/lib/maps/track-map-layer-toggle';
import { isMapBaseMode } from '@/lib/maps/map-base-mode';
import { MAP_OVERLAY_AUTO_HIDE_MS, MAP_OVERLAY_FADE_MS } from '@/lib/maps/overlay-layout';
import { MapLayersButton, MapLayersPanelCard } from '../MapLayersPanel';
import { MapNotice, MapOverlayLayout } from '../MapOverlayLayout';
import { MapThreeDButton, MapZoomControls } from '../MapZoomControls';
import { useMapChrome } from '../useMapChrome';
import { RegistryMapLegend } from '../RegistryMapLegend';
import { useSyncMapLayersUrl } from '../useMapLegendLayersUrl';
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
import { DetailsPanel, FilterPills, PanelHeading, ResultsList, SearchBar } from '../ExplorePanel';
import { MapSheet } from '../MapSheet';
import { PileStrip } from '../PileStrip';
import { CommunityLayers } from './CommunityLayers';
import { HostedMap } from './HostedMap';
import { useMapHost } from './MapHostProvider';

type Member = { kind: ItemKind; id: string };

/**
 * The community map as a screen on the shared host: the crew's routes, photos and pins, with a sidebar (desktop)
 * or a bottom sheet (phone) holding search, filter pills, the results list and the details of whatever is open.
 * The map itself is the host's; `CommunityLayers` draws on it.
 */
export function CommunityScreen({
  points,
  lines,
  initialSelection,
  initialBasemap = null,
  initialView = null,
}: {
  points: MapFeatureCollection;
  lines: MapFeatureCollection;
  initialSelection: Selection | null;
  initialBasemap?: BasemapId | null;
  /** Deep-link camera from the page. Wins over the Northeast start view. */
  initialView?: MapView | null;
}) {
  const host = useMapHost();
  const { map, ready, failed: mapFailed, baseMode, setBaseMode, threeD, setThreeD, setCredit } = host;
  const data = useMemo(() => exploreData(points, lines), [points, lines]);
  const {
    isDesktop, snap, setSnap, layersOpen, legendOpen, setLayersOpen, setLegendOpen, mapViewQuery,
  } = useMapChrome({
    mapId: 'community',
    initialView,
    initialSnap: initialSelection ? 'half' : 'peek',
  });
  const [selection, setSelection] = useState<Selection | null>(
    initialSelection && findItem(data, initialSelection) ? initialSelection : null,
  );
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
  const communityLegendRows = useMemo(() => buildCommunityMapLegendRows(data.objects, pills), [data.objects, pills]);
  const pinKindLabelsOnMap = useMemo(
    () => communityPinChips(data.objects, pills).map((chip) => chip.label),
    [data.objects, pills],
  );
  const [legendStorageReady, setLegendStorageReady] = useState(false);

  const communityRowIds = useMemo(
    () => communityLegendRows.map((row) => row.id),
    [communityLegendRows],
  );

  const urlEnabledIds = useMemo(
    () => new Set(communityCheckedIds(data.objects, pills)),
    [data.objects, pills],
  );

  useSyncMapLayersUrl({
    mapId: COMMUNITY_MAP_LEGEND_ID,
    dynamicValidIds: communityRowIds,
    enabledIds: urlEnabledIds,
    ready: legendStorageReady,
  });

  const [pile, setPile] = useState<Member[] | null>(null);
  const [pileIndex, setPileIndex] = useState(0);
  const [hint, setHint] = useState<'touch' | 'mouse' | null>(null);
  const hintTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [panelHeight, setPanelHeight] = useState(0);
  const [scrub, setScrub] = useState<RouteScrubPoint | null>(null);
  const threeDRef = useRef(false);
  const replay = useMemo(() => new ReplayController(), []);
  const replayHandle = useRef<ReturnType<typeof bindRouteMapReplay> | null>(null);
  const [replayFraction, setReplayFraction] = useState<number | null>(null);
  const sheetSnapBeforeReplay = useRef<SnapName | null>(null);

  const subscribeReplay = useCallback((cb: () => void) => replay.subscribeState(cb), [replay]);
  const replayState = useSyncExternalStore(subscribeReplay, () => replay.getState(), () => replay.getState());

  useEffect(() => {
    if (initialBasemap && isMapBaseMode(initialBasemap)) setBaseMode(initialBasemap);
  }, [initialBasemap, setBaseMode]);

  useEffect(() => {
    if (map) setCredit(baseMode);
  }, [map, baseMode, setCredit]);

  useEffect(() => {
    const rowIds = buildCommunityMapLegendRows(data.objects, emptyFilters).map((row) => row.id);
    const validIds = legendValidIdsForMap(COMMUNITY_MAP_LEGEND_ID, rowIds);
    const urlOverride =
      typeof window !== 'undefined'
        ? readMapLayersOverride(new URLSearchParams(window.location.search), validIds)
        : null;
    const saved = urlOverride
      ? communityExploreFiltersFromCheckedIds(data.objects, urlOverride)
      : resolveCommunityLegendFilters(data.objects);
    queueMicrotask(() => {
      if (saved && !samePills(saved, emptyFilters)) {
        setPills((current) => (samePills(current, emptyFilters) ? { ...saved, query: '' } : current));
      }
      setLegendStorageReady(true);
    });
  }, [data.objects]);

  useEffect(() => {
    if (!legendStorageReady) return;
    saveMapLegendCheckedIds(COMMUNITY_MAP_LEGEND_ID, communityCheckedIds(data.objects, pills));
  }, [data.objects, legendStorageReady, pills]);

  useEffect(() => () => {
    if (hintTimer.current) clearTimeout(hintTimer.current);
  }, []);

  useEffect(() => {
    threeDRef.current = threeD;
  }, [threeD]);

  useEffect(() => () => replay.dispose(), [replay]);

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

  // Any new selection (or a tap on empty map) closes the pile. On a phone, choosing something raises the sheet,
  // except a photo, whose card opens on the map itself.
  const stopReplay = useCallback(() => {
    replay.hide();
    setReplayFraction(null);
    if (sheetSnapBeforeReplay.current) {
      setSnap(sheetSnapBeforeReplay.current);
      sheetSnapBeforeReplay.current = null;
    }
  }, [replay, setSnap]);

  const select = useCallback((next: Selection | null) => {
    if (replay.getState().visible || replay.getState().playing) stopReplay();
    setPile(null);
    setScrub(null);
    setReplayFraction(null);
    setSelection(next);
    if (next) setSnap(next.kind === 'photo' ? 'peek' : 'half');
  }, [replay, stopReplay, setSnap]);

  const startMapReplay = useCallback(() => {
    enableReplayThreeD(setThreeD, threeDRef);
    if (!isDesktop) {
      sheetSnapBeforeReplay.current = snap;
      setSnap('peek');
    }
    replay.play();
  }, [isDesktop, replay, snap, setSnap, setThreeD]);

  const openPile = useCallback((members: Member[]) => {
    setSelection(null);
    setSnap('peek');
    setPileIndex(0);
    setPile(members);
  }, [setSnap]);

  const lowerSheet = useCallback(() => setSnap('peek'), [setSnap]);
  const raiseSheetForSearch = useCallback(() => setSnap((current) => (current === 'peek' ? 'half' : current)), [setSnap]);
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
    if (!map || !canFlyover || !ready || cardItem?.kind !== 'route') {
      replayHandle.current?.dispose();
      replayHandle.current = null;
      return;
    }
    replayHandle.current?.dispose();
    replayHandle.current = bindRouteMapReplay({
      map,
      mapReady: ready,
      replay,
      routeColor: cardItem.color,
      threeDRef,
      enabled: true,
    });
    return () => {
      replayHandle.current?.dispose();
      replayHandle.current = null;
    };
  }, [map, canFlyover, cardItem?.color, cardItem?.id, cardItem?.kind, ready, replay, routeCoords]);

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
  }, [replayState.playing, replayState.visible, setSnap]);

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
  const notices = mapFailed ? null : (
    <>
      {total === 0 ? <MapNotice>Nothing on the map yet.</MapNotice> : null}
      {total > 0 && items.length === 0 ? <MapNotice>Nothing matches your filters.</MapNotice> : null}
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
      <MapZoomControls map={map} />
      <MapThreeDButton on={threeD} onToggle={() => changeThreeD(!threeD)} />
      <MapLayersButton open={layersOpen} onOpenChange={setLayersOpen} />
    </>
  );

  const layersPanel = !mapFailed && layersOpen ? (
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
  ) : null;

  const legend = mapFailed || communityLegendRows.length === 0 ? null : (
    <>
      {communityLegendRows.length > 0 ? (
        <RegistryMapLegend
          variant="checkbox"
          mapId={COMMUNITY_MAP_LEGEND_ID}
          rows={communityLegendRows}
          title="Legend"
          ariaLabel="Community map legend"
          open={legendOpen}
          onOpenChange={setLegendOpen}
          onToggle={(id) => {
            setPills((current) => {
              const next = toggleCommunityLegendFilter({ ...current, query: '' }, id, pinKindLabelsOnMap);
              const on = buildCommunityMapLegendRows(data.objects, next).find((row) => row.id === id)?.checked;
              if (on !== undefined) trackMapLayerToggle(COMMUNITY_MAP_LEGEND_ID, id, on);
              return next;
            });
          }}
        />
      ) : null}
    </>
  );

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

  const sheet = (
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
    <>
      <HostedMap />
      <CommunityLayers
        data={data}
        items={items}
        lines={shownLines}
        selection={card}
        highlight={current}
        onSelect={select}
        onPile={openPile}
        pile={pile}
        initialView={mapViewQuery}
        onUserPan={lowerSheet}
        bottomInset={!isDesktop && card && card.kind !== 'photo' ? (replayActive ? 0 : panelHeight) : 0}
        scrub={replayActive ? null : scrubOnMap}
        replayActive={replayActive}
      />
    </>
  );

  return (
    <div
      className="hub relative flex h-full w-full overflow-hidden overscroll-none bg-surface-gray"
      data-strip={pile && pile.length > 1 && !card ? 'true' : 'false'}
    >
      {isDesktop ? (
        <aside aria-label="Map search and results" className="map-sidebar flex h-full shrink-0 flex-col overflow-hidden border-r border-hairline bg-surface">
          {cardItem ? null : (
            <div className="flex shrink-0 items-center gap-2 px-4 py-3">
              <SearchBar state={filters} onChange={setFilters} />
            </div>
          )}
          {details ?? listBody}
        </aside>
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
