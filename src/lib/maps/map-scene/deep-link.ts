import { encodeMapLayersParam } from '@/lib/maps/map-layers-url';
import { defaultCommunityMapLegendRows } from '@/lib/maps/community-map-legend';
import {
  legendRowIdsForMap,
  mapPresetToMapType,
  presetDefaultCheckedIds,
  type MapPresetId,
} from '@/lib/maps/map-presets';
import { ACTIVITIES } from '@/lib/activities';
import { migrateUnifiedLegendCheckedIds, unifiedRouteActivityId } from '@/lib/maps/unified-map-legend-migrate';
import { defaultUnifiedCheckedIds, unifiedLegendValidIds } from '@/lib/maps/unified-map-legend';
import type { PagePreviewMapId, PagePreviewSelection } from '@/lib/maps/page-preview';
import { defaultPreviewZoom, isPreviewLatLng } from '@/lib/maps/page-preview';

function presetForPreviewMapId(mapId: PagePreviewMapId): MapPresetId {
  if (mapId === 'backcountry') return 'hike';
  if (mapId === 'fishing') return 'fish';
  return mapId;
}

/** Registry legend row ids turned on for a preview context (factory defaults for that topic). */
export function previewContextLayerIds(mapId: PagePreviewMapId): Set<string> {
  const preset = presetForPreviewMapId(mapId);
  const mapType = mapPresetToMapType(preset);
  const valid = unifiedLegendValidIds();
  const forMap = legendRowIdsForMap(mapType);

  if (mapType === 'community') {
    const rows = defaultCommunityMapLegendRows([]);
    const checked = rows.filter((row) => row.checked).map((row) => row.id);
    return new Set([...migrateUnifiedLegendCheckedIds(checked)].filter((id) => valid.has(id)));
  }

  const fromPreset = migrateUnifiedLegendCheckedIds([...presetDefaultCheckedIds(preset)]);
  if (fromPreset.size > 0) {
    return new Set([...fromPreset].filter((id) => valid.has(id)));
  }

  return new Set(
    [...defaultUnifiedCheckedIds()].filter((id) => forMap.has(id) && valid.has(id)),
  );
}

/** Layers a `/map?preset=` link opens with. */
export function mapPresetLayerIds(preset: MapPresetId): Set<string> {
  // The crew's own things come from live data, so the old community legend has no fixed rows to copy.
  if (preset === 'community') return new Set(['photos', 'pins', ...ACTIVITIES.map(unifiedRouteActivityId)]);
  const ids = previewContextLayerIds(mapPresetToMapType(preset));
  if (preset === 'hike') ids.add('challenge_peaks');
  if (ids.has('places')) ids.add('forecast');
  return ids;
}

/**
 * Deep link to the unified `/map` at a spot with layers that match the preview topic.
 * Omits legacy `preset=`; use `layers=` so the host applies the right toggles.
 */
export function unifiedMapDeepLink(opts: {
  mapId: PagePreviewMapId;
  lat: number;
  lng: number;
  zoom?: number;
  selection?: PagePreviewSelection;
  layerIds?: Iterable<string>;
}): string | null {
  const { mapId, lat, lng, selection } = opts;
  if (!isPreviewLatLng(lat, lng)) return null;
  const zoom = opts.zoom ?? defaultPreviewZoom(mapId);
  if (!Number.isFinite(zoom)) return null;

  const params = new URLSearchParams({
    lng: String(lng),
    lat: String(lat),
    zoom: String(zoom),
  });
  if (selection?.id) params.set(selection.kind, selection.id);

  const checked = opts.layerIds ?? previewContextLayerIds(mapId);
  const valid = unifiedLegendValidIds();
  const encoded = encodeMapLayersParam(checked, valid);
  params.set('layers', encoded);

  return `/map?${params.toString()}`;
}

/** @deprecated name kept for pin page imports — same as {@link unifiedMapDeepLink}. */
export function pinMapDeepLink(input: {
  id: string;
  kind: string;
  lat: number;
  lng: number;
  zoom?: number;
}): string {
  const mapId: PagePreviewMapId = input.kind === 'put_in' ? 'fishing' : 'backcountry';
  return (
    unifiedMapDeepLink({
      mapId,
      lat: input.lat,
      lng: input.lng,
      zoom: input.zoom ?? 13,
      selection: { kind: 'pin', id: input.id },
    }) ?? '/map'
  );
}

export function communityMapDeepLink(lng: number, lat: number, zoom = 12): string {
  return unifiedMapDeepLink({ mapId: 'community', lat, lng, zoom }) ?? '/map';
}

export { communityMapDeepLink as communityMapHref, pinMapDeepLink as pinMapHref };