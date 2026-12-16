'use client';

import { useEffect, useRef } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { LngLatBounds, Map as MlMap, Marker, Popup, type GeoJSONSource } from 'maplibre-gl';
import { jumpToMapView } from '@/lib/maps/map-view';
import { nearestTrack, type TrackCandidate } from '@/lib/nearest-line';
import {
  findItem,
  itemKey,
  pileAt,
  pileTolerancePx,
  thumbSrc,
  type ExploreData,
  type ItemKind,
  type MapItem,
  type ScreenItem,
  type Selection,
} from '@/lib/maps/map-explore';
import type { MapFeatureCollection } from '@/lib/posts';
import { MapPopupCard } from '../MapPopupCard';
import { PhotoPopupCard } from '../ExplorePanel';
import { openUnifiedMapPopupForItem } from '@/lib/maps/map-unified-popup-click';
import { communityPinPopupModel } from '@/lib/maps/objects/community-popup';
import { useMapHost } from './MapHostProvider';
import { addCommunityLayers, ROUTES } from '@/lib/maps/layers/community-layers';
import {
  COMMUNITY_PHOTOS,
  PHOTO_DOT,
  PHOTO_HIT,
  communityPhotoPinGeoJson,
} from '@/lib/maps/layers/community-photo-layers';
import {
  COMMUNITY_PINS,
  PIN_DOT,
  PIN_HIT,
  syncCommunityPinGeoJson,
} from '@/lib/maps/layers/community-pin-layers';

export type PileMember = { kind: ItemKind; id: string };

type Props = {
  data: ExploreData;
  /** Items the pills let onto the map. */
  items: MapItem[];
  /** Route lines for the routes in `items`. */
  lines: MapFeatureCollection;
  selection: Selection | null;
  /** A marker to lift without selecting it (the card being looked at in the pile strip). */
  highlight: PileMember | null;
  onSelect: (selection: Selection | null) => void;
  onPile: (members: PileMember[]) => void;
  pile: PileMember[] | null;
  /** Deep-link camera from `?lat=&lng=&zoom=`. */
  initialView?: { lng: number; lat: number; zoom: number } | null;
  /** The person dragged the map (not a move the app made). */
  onUserPan: () => void;
  /** How much of the bottom of the map the phone sheet covers, so the selection stays clear of it. */
  bottomInset: number;
  /** A spot along the open route (from dragging along its elevation profile). */
  scrub: { lng: number; lat: number; color: string } | null;
  /** While route replay is running, skip refitting the camera to the selection. */
  replayActive?: boolean;
  /** Unified /map: one host click handler opens popups; this layer only draws and highlights. */
  delegatedPopupClicks?: boolean;
};

/** How far (pixels) from a tap a line still counts as tapped: a finger is blunter than a mouse. */
function clickReach(): number {
  return window.matchMedia('(pointer: coarse)').matches ? 24 : 12;
}

/** Every route line near a tap, as screen-pixel lines (topmost first). */
function routeCandidates(map: MlMap, data: ExploreData, point: { x: number; y: number }, reach: number): TrackCandidate[] {
  if (!map.getLayer('explore-route-hit')) return [];
  const features = map.queryRenderedFeatures(
    [[point.x - reach, point.y - reach], [point.x + reach, point.y + reach]],
    { layers: ['explore-route-hit'] },
  );
  const seen = new Set<string>();
  const out: TrackCandidate[] = [];
  features.forEach((feature, index) => {
    const id = feature.properties?.trackId;
    if (typeof id !== 'string' || seen.has(id)) return;
    seen.add(id);
    const coords = data.lines.get(id);
    if (!coords) return;
    out.push({ kind: 'route', id, order: index, line: coords.map((coord) => map.project(coord)) });
  });
  return out;
}

/** Visible markers (and route starts) as screen points, for working out piles. */
function screenItems(map: MlMap, items: MapItem[]): ScreenItem[] {
  return items.map((item) => {
    const projected = map.project([item.lng, item.lat]);
    return { kind: item.kind, id: item.id, x: projected.x, y: projected.y };
  });
}

export function fitPile(map: MlMap, data: ExploreData, members: PileMember[], bottomInset: number) {
  const bounds = new LngLatBounds();
  for (const member of members) {
    const item = findItem(data, member);
    if (item) bounds.extend([item.lng, item.lat]);
  }
  if (bounds.isEmpty()) return;
  map.fitBounds(bounds, {
    padding: { top: 96, bottom: Math.max(bottomInset + 200, 220), left: 48, right: 48 },
    maxZoom: 15,
    duration: 650,
  });
}

function focusSelection(map: MlMap, data: ExploreData, selection: Selection, duration: number, bottomInset: number) {
  if (!selection.fly) return;
  const item = findItem(data, selection);
  if (selection.kind === 'route') {
    const coords = data.lines.get(selection.id);
    if (coords && coords.length > 1) {
      const bounds = coords.reduce((box, coord) => box.extend(coord), new LngLatBounds(coords[0], coords[0]));
      const height = map.getContainer().clientHeight;
      map.fitBounds(bounds, {
        padding: { top: Math.min(120, Math.round(height * 0.1)), bottom: Math.max(bottomInset + 24, 56), left: 48, right: 48 },
        maxZoom: 15,
        duration,
      });
      return;
    }
  }
  if (!item) return;
  const zoom = Math.max(map.getZoom(), 13);
  if (selection.kind === 'photo' && bottomInset <= 0) {
    // Leave room above the photo for its popup card.
    const drop = Math.min(170, Math.round(map.getContainer().clientHeight * 0.24));
    map.easeTo({ center: [item.lng, item.lat], offset: [0, drop], zoom, duration });
    return;
  }
  map.easeTo({
    center: [item.lng, item.lat],
    zoom,
    padding: { top: 48, bottom: Math.max(bottomInset + 24, 56), left: 32, right: 32 },
    duration,
  });
}

type MarkerCtx = {
  items: MapItem[];
  activeKey: string | null;
  openKey: string | null;
  onTap: (item: MapItem) => void;
};

function markerElement(item: MapItem, index: number, ctx: MarkerCtx): HTMLButtonElement {
  const el = document.createElement('button');
  el.type = 'button';
  el.dataset.key = itemKey(item);
  el.dataset.active = ctx.activeKey === itemKey(item) ? 'true' : 'false';
  el.dataset.open = ctx.openKey === itemKey(item) ? 'true' : 'false';
  el.setAttribute('aria-label', item.title);
  el.style.zIndex = String(index);
  el.style.setProperty('--pin-color', item.color);
  const thumb = thumbSrc(item, 96);
  if (!thumb) return el;
  const face = document.createElement('span');
  face.className = 'explore-marker-face';
  el.className = 'explore-marker explore-marker-photo';
  face.style.backgroundImage = `url("${thumb}")`;
  el.append(face);
  el.addEventListener('click', (event) => {
    event.stopPropagation();
    ctx.onTap(item);
  });
  return el;
}

/** Photo thumbnails in the viewport; photos without thumbs use the GPU pin layer. */
function renderPhotoMarkers(map: MlMap, ctx: MarkerCtx, markers: Map<string, Marker>, force: boolean) {
  if (force) {
    markers.forEach((marker) => marker.remove());
    markers.clear();
  }
  const view = map.getBounds();
  const padLng = (view.getEast() - view.getWest()) * 0.25;
  const padLat = (view.getNorth() - view.getSouth()) * 0.25;
  const wanted = new Set<string>();
  ctx.items.forEach((item, index) => {
    if (item.kind !== 'photo' || !thumbSrc(item, 96)) return;
    if (item.lng < view.getWest() - padLng || item.lng > view.getEast() + padLng) return;
    if (item.lat < view.getSouth() - padLat || item.lat > view.getNorth() + padLat) return;
    const key = itemKey(item);
    wanted.add(key);
    if (markers.has(key)) return;
    markers.set(
      key,
      new Marker({ element: markerElement(item, index, ctx), anchor: 'center' })
        .setLngLat([item.lng, item.lat])
        .addTo(map),
    );
  });
  markers.forEach((marker, key) => {
    if (wanted.has(key)) return;
    marker.remove();
    markers.delete(key);
  });
}

function syncCommunityPhotoPins(map: MlMap, items: MapItem[]) {
  (map.getSource(COMMUNITY_PHOTOS) as GeoJSONSource | undefined)?.setData(communityPhotoPinGeoJson(items));
  syncCommunityPinGeoJson(map, items);
}

/**
 * The community map's layers on the shared host: route lines and photo symbols, with their
 * taps, piles, selection highlight and photo card. Draws nothing itself; everything goes onto the host's map and
 * is taken off again when the screen goes.
 */
export function CommunityLayers(props: Props) {
  const { map, ready, lookEpoch, frameView } = useMapHost();
  const { items, lines, selection, highlight, pile, bottomInset, scrub, replayActive } = props;
  const mountedRef = useRef(false);
  const markersRef = useRef(new Map<string, Marker>());
  const scrubMarkerRef = useRef<Marker | null>(null);
  const selectedRouteRef = useRef<string | null>(null);
  const activePhotoRef = useRef<string | null>(null);
  const activePinRef = useRef<string | null>(null);
  const latest = useRef(props);
  // A deep-link already framed the camera; skip the first selection easeTo so it cannot zoom out or away.
  const holdSelectionFocus = useRef(false);
  const framedRef = useRef(false);
  useEffect(() => {
    latest.current = props;
  });
  const mapRef = useRef<MlMap | null>(null);
  useEffect(() => {
    mapRef.current = map;
  }, [map]);

  const markerCtx = (): MarkerCtx => {
    const p = latest.current;
    const activeKey = p.selection && p.selection.kind !== 'route'
      ? itemKey(p.selection)
      : p.highlight ? itemKey(p.highlight) : null;
    return {
      items: p.items,
      activeKey,
      openKey: p.selection?.kind === 'photo' ? itemKey(p.selection) : null,
      onTap: (item) => {
        const current = mapRef.current;
        const now = latest.current;
        if (!current) return;
        if (now.delegatedPopupClicks) {
          openUnifiedMapPopupForItem(current, item);
          return;
        }
        pickFromPoint(current, current.project([item.lng, item.lat]), item.kind, item.id);
      },
    };
  };

  function pickFromPoint(map: MlMap, point: { x: number; y: number }, kind: ItemKind, id: string) {
    const now = latest.current;
    const members = pileAt(point, { kind, id }, screenItems(map, now.items), pileTolerancePx(map.getZoom()));
    if (members.length > 1) {
      now.onPile(members);
      fitPile(map, now.data, members, now.bottomInset);
      return;
    }
    now.onSelect({ kind, id });
  }

  // Put the layers on the host's map when it is ready; take every one of them off when the screen goes.
  useEffect(() => {
    if (!map || !ready) return;
    const p = latest.current;
    addCommunityLayers(map, p.lines);
    syncCommunityPhotoPins(map, p.items);
    selectedRouteRef.current = null;
    activePhotoRef.current = null;
    activePinRef.current = null;
    syncSelectedRoute(map, p.selection);
    syncActivePhoto(map, p.selection, p.highlight);
    syncActivePin(map, p.selection, p.highlight);
    renderPhotoMarkers(map, markerCtx(), markersRef.current, true);
    mountedRef.current = true;

    // First time on this map: a deep link frames the camera, else the selection, else the host's own default.
    if (!framedRef.current) {
      framedRef.current = true;
      if (p.initialView) {
        frameView(p.initialView);
        if (p.selection) holdSelectionFocus.current = true;
      } else if (p.selection && findItem(p.data, p.selection)) {
        frameView(null);
        focusSelection(map, p.data, { ...p.selection, fly: true }, 0, p.bottomInset);
      } else {
        frameView(null);
      }
    }

    const handlers: Array<() => void> = [];
    const on = (...args: [string, ...unknown[]]) => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const m = map as any;
      m.on(...args);
      handlers.push(() => m.off(...args));
    };
    const setCursor = (value: string) => () => { map.getCanvas().style.cursor = value; };

    if (!p.delegatedPopupClicks) {
      on('click', PHOTO_HIT, (event: { point: { x: number; y: number }; features?: GeoJSON.Feature[] }) => {
        const feature = event.features?.[0];
        const id = feature?.id ?? feature?.properties?.id;
        if (typeof id !== 'string') return;
        if (!findItem(latest.current.data, { kind: 'photo', id })) return;
        pickFromPoint(map, event.point, 'photo', id);
      });
      on('click', PIN_HIT, (event: { point: { x: number; y: number }; features?: GeoJSON.Feature[] }) => {
        const feature = event.features?.[0];
        const id = feature?.id ?? feature?.properties?.id;
        if (typeof id !== 'string') return;
        if (!findItem(latest.current.data, { kind: 'pin', id })) return;
        pickFromPoint(map, event.point, 'pin', id);
      });
      on('mouseenter', PHOTO_HIT, setCursor('pointer'));
      on('mouseleave', PHOTO_HIT, setCursor(''));
      on('mouseenter', PIN_HIT, setCursor('pointer'));
      on('mouseleave', PIN_HIT, setCursor(''));
      on('click', (event: { point: { x: number; y: number } }) => {
        const hitLayers = [PHOTO_HIT, PIN_HIT].filter((id) => Boolean(map.getLayer(id)));
        if (map.queryRenderedFeatures([event.point.x, event.point.y], { layers: hitLayers }).length > 0) return;
        const now = latest.current;
        const reach = clickReach();
        const hit = nearestTrack(event.point as never, routeCandidates(map, now.data, event.point, reach), reach);
        if (!hit) {
          now.onSelect(null);
          return;
        }
        const members = pileAt(event.point, { kind: 'route', id: hit.id }, screenItems(map, now.items), pileTolerancePx(map.getZoom()));
        if (members.length > 1) {
          now.onPile(members);
          fitPile(map, now.data, members, now.bottomInset);
          return;
        }
        now.onSelect({ kind: 'route', id: hit.id });
      });
      on('mousemove', (event: { point: { x: number; y: number } }) => {
        const layers = ['explore-route-hit', PHOTO_HIT, PIN_HIT].filter((id) => Boolean(map.getLayer(id)));
        if (layers.length === 0) return;
        const hovering = map.queryRenderedFeatures([event.point.x, event.point.y], { layers }).length > 0;
        map.getCanvas().style.cursor = hovering ? 'pointer' : '';
      });
    }
    on('moveend', () => renderPhotoMarkers(map, markerCtx(), markersRef.current, false));
    on('dragstart', (event: { originalEvent?: unknown }) => {
      if (event.originalEvent) latest.current.onUserPan();
    });

    const markers = markersRef.current;
    return () => {
      mountedRef.current = false;
      for (const off of handlers) off();
      markers.forEach((marker) => marker.remove());
      markers.clear();
      scrubMarkerRef.current?.remove();
      scrubMarkerRef.current = null;
      for (const id of [PHOTO_HIT, PHOTO_DOT, PIN_HIT, PIN_DOT, 'explore-route-line', 'explore-route-hit', 'explore-route-casing']) {
        if (map.getLayer(id)) map.removeLayer(id);
      }
      for (const id of [COMMUNITY_PHOTOS, COMMUNITY_PINS, ROUTES]) if (map.getSource(id)) map.removeSource(id);
      map.getCanvas().style.cursor = '';
      selectedRouteRef.current = null;
      activePhotoRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- layers are put on once per map; later changes have their own effects
  }, [map, ready, lookEpoch]);

  // Lines and markers follow the pills.
  useEffect(() => {
    if (!map || !mountedRef.current) return;
    (map.getSource(ROUTES) as GeoJSONSource | undefined)?.setData(lines);
    selectedRouteRef.current = null;
    syncSelectedRoute(map, latest.current.selection);
    syncActivePhoto(map, latest.current.selection, latest.current.highlight);
    syncActivePin(map, latest.current.selection, latest.current.highlight);
    syncCommunityPhotoPins(map, items);
    renderPhotoMarkers(map, markerCtx(), markersRef.current, true);
  }, [map, lines, items]);

  // Selected route draws thicker; the selected or highlighted marker lifts.
  function syncSelectedRoute(target: MlMap, next: Selection | null) {
    if (!target.getSource(ROUTES)) return;
    const id = next?.kind === 'route' ? next.id : null;
    if (selectedRouteRef.current === id) return;
    if (selectedRouteRef.current) target.setFeatureState({ source: ROUTES, id: selectedRouteRef.current }, { selected: false });
    if (id) target.setFeatureState({ source: ROUTES, id }, { selected: true });
    selectedRouteRef.current = id;
  }

  function syncActivePhoto(target: MlMap, sel: Selection | null, light: PileMember | null) {
    if (!target.getSource(COMMUNITY_PHOTOS)) return;
    const activeId = sel?.kind === 'photo' ? sel.id : light?.kind === 'photo' ? light.id : null;
    if (activePhotoRef.current === activeId) return;
    if (activePhotoRef.current) {
      target.setFeatureState({ source: COMMUNITY_PHOTOS, id: activePhotoRef.current }, { active: false });
    }
    if (activeId) target.setFeatureState({ source: COMMUNITY_PHOTOS, id: activeId }, { active: true });
    activePhotoRef.current = activeId;
  }

  function syncActivePin(target: MlMap, sel: Selection | null, light: PileMember | null) {
    if (!target.getSource(COMMUNITY_PINS)) return;
    const activeId = sel?.kind === 'pin' ? sel.id : light?.kind === 'pin' ? light.id : null;
    if (activePinRef.current === activeId) return;
    if (activePinRef.current) {
      target.setFeatureState({ source: COMMUNITY_PINS, id: activePinRef.current }, { active: false });
    }
    if (activeId) target.setFeatureState({ source: COMMUNITY_PINS, id: activeId }, { active: true });
    activePinRef.current = activeId;
  }

  useEffect(() => {
    if (map && mountedRef.current) {
      syncSelectedRoute(map, selection);
      syncActivePhoto(map, selection, highlight);
      syncActivePin(map, selection, highlight);
    }
    const ctx = markerCtx();
    markersRef.current.forEach((marker, key) => {
      const el = marker.getElement();
      el.dataset.active = key === ctx.activeKey ? 'true' : 'false';
      el.dataset.open = key === ctx.openKey ? 'true' : 'false';
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selection, highlight, items]);

  // A new deep link (client navigation from a page preview) always wins over the current view.
  useEffect(() => {
    if (!map || !mountedRef.current || !props.initialView) return;
    jumpToMapView(map, props.initialView);
    if (latest.current.selection) holdSelectionFocus.current = true;
    // eslint-disable-next-line react-hooks/exhaustive-deps -- re-apply only when the deep-link camera changes
  }, [props.initialView?.lng, props.initialView?.lat, props.initialView?.zoom]);

  // Bring a selection into view.
  useEffect(() => {
    if (!map || !mountedRef.current || !selection || replayActive) return;
    if (holdSelectionFocus.current) {
      holdSelectionFocus.current = false;
      return;
    }
    focusSelection(map, latest.current.data, selection, 500, bottomInset);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selection, bottomInset, replayActive]);

  // Re-fit when a pile opens.
  useEffect(() => {
    if (!map || !mountedRef.current || !pile || pile.length < 2) return;
    fitPile(map, latest.current.data, pile, bottomInset);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pile, bottomInset]);

  // The dot that follows a finger along the elevation profile.
  useEffect(() => {
    if (!map) return;
    if (!scrub) {
      scrubMarkerRef.current?.remove();
      scrubMarkerRef.current = null;
      return;
    }
    if (!scrubMarkerRef.current) {
      const el = document.createElement('div');
      el.className = 'explore-scrub-dot';
      scrubMarkerRef.current = new Marker({ element: el, anchor: 'center' }).setLngLat([scrub.lng, scrub.lat]).addTo(map);
    }
    scrubMarkerRef.current.getElement().style.setProperty('--scrub-color', scrub.color);
    scrubMarkerRef.current.setLngLat([scrub.lng, scrub.lat]);
  }, [map, scrub]);

  // A selected photo opens as a card pinned to its spot.
  useEffect(() => {
    if (!map || latest.current.delegatedPopupClicks || selection?.kind !== 'photo') return;
    const item = findItem(latest.current.data, selection);
    if (!item) return;
    const node = document.createElement('div');
    const drop = Math.min(170, Math.round(map.getContainer().clientHeight * 0.24));
    node.style.setProperty('--card-max', `${Math.max(220, Math.round(map.getContainer().clientHeight / 2 + drop - 56))}px`);
    const root: Root = createRoot(node);
    root.render(<PhotoPopupCard item={item} onClose={() => latest.current.onSelect(null)} />);
    const popup = new Popup({
      closeButton: false,
      closeOnClick: false,
      offset: 0,
      maxWidth: 'none',
      className: 'explore-popup',
      anchor: 'bottom',
      focusAfterOpen: false,
    })
      .setLngLat([item.lng, item.lat])
      .setDOMContent(node)
      .addTo(map);

    // Keep the card inside the map sideways.
    const content = popup.getElement().querySelector<HTMLElement>('.maplibregl-popup-content');
    const keepOnScreen = () => {
      if (!content) return;
      content.style.translate = '0px 0px';
      const card = content.getBoundingClientRect();
      const view = map.getContainer().getBoundingClientRect();
      let dx = 0;
      if (card.left < view.left + 12) dx = view.left + 12 - card.left;
      else if (card.right > view.right - 12) dx = view.right - 12 - card.right;
      content.style.translate = `${Math.round(dx)}px 0px`;
    };
    // Scrolling over the card zooms the map, unless the card itself has more to scroll.
    const popupEl = popup.getElement();
    const passWheelToMap = (event: WheelEvent) => {
      const cardEl = popupEl.querySelector('article');
      if (cardEl && cardEl.scrollHeight > cardEl.clientHeight + 1) {
        const atTop = cardEl.scrollTop <= 0;
        const atBottom = cardEl.scrollTop + cardEl.clientHeight >= cardEl.scrollHeight - 1;
        if (event.deltaY < 0 ? !atTop : !atBottom) return;
      }
      event.preventDefault();
      map.getCanvasContainer().dispatchEvent(new WheelEvent('wheel', event));
    };
    popupEl.addEventListener('wheel', passWheelToMap, { passive: false });
    map.on('move', keepOnScreen);
    const watcher = new ResizeObserver(keepOnScreen);
    watcher.observe(node);
    requestAnimationFrame(keepOnScreen);
    return () => {
      map.off('move', keepOnScreen);
      popupEl.removeEventListener('wheel', passWheelToMap);
      watcher.disconnect();
      popup.remove();
      queueMicrotask(() => root.unmount());
    };
  }, [map, selection]);

  // Selected crew pin opens the shared map popup card (community screen only; unified /map uses one click handler).
  useEffect(() => {
    if (!map || latest.current.delegatedPopupClicks || selection?.kind !== 'pin') return;
    const item = findItem(latest.current.data, selection);
    if (!item) return;
    const node = document.createElement('div');
    const root: Root = createRoot(node);
    const model = communityPinPopupModel(item);
    root.render(<MapPopupCard model={model} onClose={() => latest.current.onSelect(null)} />);
    const popup = new Popup({
      closeButton: false,
      closeOnClick: true,
      maxWidth: 'none',
      className: 'explore-popup',
      offset: 10,
      focusAfterOpen: false,
    })
      .setLngLat([item.lng, item.lat])
      .setDOMContent(node)
      .addTo(map);
    return () => {
      popup.remove();
      queueMicrotask(() => root.unmount());
    };
  }, [map, selection]);

  return null;
}
