import type { Map as MlMap, MapLayerMouseEvent, PointLike, Popup } from 'maplibre-gl';
import { openMapPopup } from '@/components/map/mount-popup';
import { nearestTrack, type TrackCandidate } from '@/lib/nearest-line';
import { enrichFishingLiveStationProperties, FISHING_LIVE_STATION_KINDS } from '@/lib/maps/layers/fishing-popup';
import { buildUnifiedMapPopupModel, COMMUNITY_HIT_LAYERS } from '@/lib/maps/map-unified-popup-build';
import { PHOTO_HIT } from '@/lib/maps/layers/community-photo-layers';
import { PIN_HIT } from '@/lib/maps/layers/community-pin-layers';
import {
  findItem,
  pileAt,
  pileTolerancePx,
  type ExploreData,
  type ItemKind,
  type MapItem,
  type ScreenItem,
} from '@/lib/maps/map-explore';
import { mapPopupHitLayerIds } from '@/lib/maps/map-popup-hit-layers';
import {
  dedupeMapPopupHits,
  popupLngLatFromFeature,
  queryMapPopupHits,
  type MapPopupHit,
} from '@/lib/maps/map-popup-router';
import { communityItemPopupModel } from '@/lib/maps/objects/community-popup';
import type { MapPopupModel } from '@/lib/maps/popup-model';
import { withPopupAt } from '@/lib/maps/popup-grid-forecast-chip';
import { ensureRelatedLinksSlice } from '@/lib/maps/related-links-slice';

const ROUTE_HIT_LAYER = 'explore-route-hit';

function clickReach(): number {
  if (typeof window === 'undefined') return 12;
  return window.matchMedia('(pointer: coarse)').matches ? 24 : 12;
}

function routeCandidates(
  map: MlMap,
  data: ExploreData,
  point: { x: number; y: number },
  reach: number,
): TrackCandidate[] {
  if (!map.getLayer(ROUTE_HIT_LAYER)) return [];
  const features = map.queryRenderedFeatures(
    [[point.x - reach, point.y - reach], [point.x + reach, point.y + reach]],
    { layers: [ROUTE_HIT_LAYER] },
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

function screenItems(map: MlMap, items: MapItem[]): ScreenItem[] {
  return items.map((item) => {
    const projected = map.project([item.lng, item.lat]);
    return { kind: item.kind, id: item.id, x: projected.x, y: projected.y };
  });
}

function featureId(hit: MapPopupHit): string | null {
  const feature = hit.feature;
  const fromId = feature.id ?? feature.properties?.id;
  if (typeof fromId === 'string' && fromId.length > 0) return fromId;
  return null;
}

function communityPrimaryFromHits(
  hits: readonly MapPopupHit[],
  data: ExploreData,
): { kind: ItemKind; id: string } | null {
  for (const hit of hits) {
    if (hit.layerId === PIN_HIT) {
      const id = featureId(hit);
      if (id && findItem(data, { kind: 'pin', id })) return { kind: 'pin', id };
    }
    if (hit.layerId === PHOTO_HIT) {
      const id = featureId(hit);
      if (id && findItem(data, { kind: 'photo', id })) return { kind: 'photo', id };
    }
    if (hit.layerId === ROUTE_HIT_LAYER) {
      const trackId = hit.feature.properties?.trackId;
      if (typeof trackId === 'string' && findItem(data, { kind: 'route', id: trackId })) {
        return { kind: 'route', id: trackId };
      }
    }
  }
  return null;
}

function communityPrimaryNearRoute(
  map: MlMap,
  point: PointLike,
  data: ExploreData,
): { kind: ItemKind; id: string } | null {
  const reach = clickReach();
  const hit = nearestTrack(point as never, routeCandidates(map, data, point as { x: number; y: number }, reach), reach);
  if (!hit) return null;
  return findItem(data, { kind: 'route', id: hit.id }) ? { kind: 'route', id: hit.id } : null;
}

function modelKey(model: MapPopupModel): string {
  return `${model.kindLabel}:${model.title}`;
}

async function enrichFishingHits(
  hits: MapPopupHit[],
  lngLat: { lng: number; lat: number },
  origin: string,
): Promise<void> {
  for (const hit of hits) {
    const props = hit.feature.properties as Record<string, string> | undefined;
    if (!props) continue;
    const kind = props.kind;
    if (!kind || !FISHING_LIVE_STATION_KINDS.has(kind) || (props.detail ?? '').trim()) continue;
    const at = popupLngLatFromFeature(hit.feature, lngLat);
    const enriched = await enrichFishingLiveStationProperties(props, origin, at.lng, at.lat);
    if (enriched !== props) Object.assign(props, enriched);
  }
}

export type UnifiedMapPopupContext = {
  data: ExploreData;
  items: MapItem[];
  origin: string;
};

/** One popup model per feature under the tap. Community piles become several rows in one card. */
export async function resolveUnifiedMapPopupModels(
  map: MlMap,
  point: PointLike,
  lngLat: { lng: number; lat: number },
  ctx: UnifiedMapPopupContext,
): Promise<MapPopupModel[]> {
  await ensureRelatedLinksSlice();
  const hits = dedupeMapPopupHits(queryMapPopupHits(map, point, mapPopupHitLayerIds(map)));
  const primary =
    communityPrimaryFromHits(hits, ctx.data)
    ?? communityPrimaryNearRoute(map, point, ctx.data);

  if (hits.length === 0) {
    if (!primary) return [];
    const item = findItem(ctx.data, primary);
    return item ? [withPopupAt(communityItemPopupModel(item), { lat: item.lat, lng: item.lng })] : [];
  }

  await enrichFishingHits(hits, lngLat, ctx.origin);

  const pile =
    primary
      ? pileAt(
          point as { x: number; y: number },
          primary,
          screenItems(map, ctx.items),
          pileTolerancePx(map.getZoom()),
        )
      : [];

  const buildFromHit = (hit: MapPopupHit) => {
    const model = buildUnifiedMapPopupModel(hit, lngLat);
    if (!model) return null;
    const at = popupLngLatFromFeature(hit.feature, lngLat);
    return withPopupAt(model, { lat: at.lat, lng: at.lng });
  };

  if (pile.length > 1) {
    const nonCommunity = hits.filter((hit) => !COMMUNITY_HIT_LAYERS.has(hit.layerId));
    const models: MapPopupModel[] = [];
    const seen = new Set<string>();
    for (const hit of nonCommunity) {
      const model = buildFromHit(hit);
      if (!model || seen.has(modelKey(model))) continue;
      seen.add(modelKey(model));
      models.push(model);
    }
    for (const member of pile) {
      const item = findItem(ctx.data, member);
      if (!item) continue;
      const model = communityItemPopupModel(item);
      const key = modelKey(model);
      if (seen.has(key)) continue;
      seen.add(key);
      models.push(withPopupAt(model, { lat: item.lat, lng: item.lng }));
    }
    return models;
  }

  const models: MapPopupModel[] = [];
  const seen = new Set<string>();
  for (const hit of hits) {
    if (COMMUNITY_HIT_LAYERS.has(hit.layerId)) {
      const member = communityPrimaryFromHits([hit], ctx.data);
      if (!member) continue;
      const item = findItem(ctx.data, member);
      if (!item) continue;
      const model = withPopupAt(communityItemPopupModel(item), { lat: item.lat, lng: item.lng });
      const key = modelKey(model);
      if (seen.has(key)) continue;
      seen.add(key);
      models.push(model);
      continue;
    }
    const model = buildFromHit(hit);
    if (!model || seen.has(modelKey(model))) continue;
    seen.add(modelKey(model));
    models.push(model);
  }
  return models;
}

export function mountUnifiedMapPopupClick(
  map: MlMap,
  ctx: UnifiedMapPopupContext,
  options: {
    onCommunitySelect?: (member: { kind: ItemKind; id: string } | null) => void;
    onOpenDetail?: (input: {
      models: MapPopupModel[];
      lngLat: { lng: number; lat: number };
      communityHint: { kind: ItemKind; id: string } | null;
    }) => void;
  } = {},
): () => void {
  let popup: Popup | null = null;
  const close = () => {
    popup?.remove();
    popup = null;
  };

  const openAt = async (
    point: PointLike,
    lngLat: { lng: number; lat: number },
    communityHint?: { kind: ItemKind; id: string } | null,
  ) => {
    const models = await resolveUnifiedMapPopupModels(map, point, lngLat, ctx);
    if (models.length === 0) {
      close();
      options.onCommunitySelect?.(null);
      options.onOpenDetail?.({ models: [], lngLat, communityHint: null });
      return;
    }
    const hits = dedupeMapPopupHits(queryMapPopupHits(map, point, mapPopupHitLayerIds(map)));
    const primary =
      communityHint
      ?? communityPrimaryFromHits(hits, ctx.data)
      ?? communityPrimaryNearRoute(map, point, ctx.data);
    options.onCommunitySelect?.(primary);
    if (options.onOpenDetail) {
      close();
      options.onOpenDetail({ models, lngLat, communityHint: primary });
      return;
    }
    close();
    popup = openMapPopup(map, lngLat, models.length === 1 ? models[0]! : models);
  };

  const onMapClick = (event: MapLayerMouseEvent) => {
    void openAt(event.point, event.lngLat);
  };

  const onMove = (event: MapLayerMouseEvent) => {
    const layerIds = mapPopupHitLayerIds(map);
    const hoveringFeatures = layerIds.length > 0 && map.queryRenderedFeatures(event.point, { layers: layerIds }).length > 0;
  const routeHover =
      !hoveringFeatures
      && nearestTrack(
        event.point as never,
        routeCandidates(map, ctx.data, event.point, clickReach()),
        clickReach(),
      );
    map.getCanvas().style.cursor = hoveringFeatures || routeHover ? 'pointer' : '';
  };

  map.on('click', onMapClick);
  map.on('mousemove', onMove);

  const openForItem = (item: MapItem) => {
    const point = map.project([item.lng, item.lat]);
    void openAt(point, { lng: item.lng, lat: item.lat }, { kind: item.kind, id: item.id });
  };

  (map as MlMap & { __unifiedPopupOpenItem?: (item: MapItem) => void }).__unifiedPopupOpenItem = openForItem;

  return () => {
    map.off('click', onMapClick);
    map.off('mousemove', onMove);
    delete (map as MlMap & { __unifiedPopupOpenItem?: (item: MapItem) => void }).__unifiedPopupOpenItem;
    close();
    map.getCanvas().style.cursor = '';
  };
}

/** Photo thumbnail markers on the unified map call this instead of their own click handler. */
export function openUnifiedMapPopupForItem(map: MlMap, item: MapItem): void {
  const opener = (map as MlMap & { __unifiedPopupOpenItem?: (item: MapItem) => void }).__unifiedPopupOpenItem;
  opener?.(item);
}