import { USA_TOPO_TILE_MAX_ZOOM, USA_TOPO_TILES } from '@/lib/maps/map';
import { PLACE_DEEP_LINK_ZOOM } from '@/lib/maps/map-view';
import { SHORE_SPOTS } from '@/lib/fishing/shore-spots';
import { weatherMapObjectsFromConfig } from '@/lib/maps/objects/weather';
import { pointFromGeometry } from '@/lib/maps/objects/location';
import { milesBetween } from '@/lib/mountain-weather/geo-miles';
import type { MapData } from '@/lib/posts';

/** Maps a page preview may open on the full map host. */
export type PagePreviewMapId = 'community' | 'weather' | 'fishing' | 'backcountry';

export type PagePreviewSelection = { kind: 'pin' | 'photo' | 'track' | 'post'; id: string };

export type PagePreviewPin = { id: string; lat: number; lng: number };

export type PagePreviewLine = { id: string; coordinates: [number, number][] };

export const PAGE_PREVIEW_ZOOM: Record<PagePreviewMapId, number> = {
  community: PLACE_DEEP_LINK_ZOOM,
  weather: PLACE_DEEP_LINK_ZOOM,
  fishing: PLACE_DEEP_LINK_ZOOM,
  backcountry: PLACE_DEEP_LINK_ZOOM,
};

export const PAGE_PREVIEW_WIDTH = 176;
export const PAGE_PREVIEW_HEIGHT = 128;
export const PAGE_PREVIEW_NEAR_CAP = 40;
/** How far the weather and fishing previews look for their pins (the community preview uses `loadMapDataNear`). */
export const PAGE_PREVIEW_RADIUS_M = 25_000;

const TILE_SIZE = 256;
const METERS_PER_MILE = 1609.344;

export function isPreviewLatLng(lat: number, lng: number): boolean {
  return Number.isFinite(lat) && Number.isFinite(lng) && lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180;
}

export function defaultPreviewZoom(mapId: PagePreviewMapId): number {
  return PAGE_PREVIEW_ZOOM[mapId];
}

/** Deep link to the matching full map, or `null` when the point is missing or invalid. */
export function pagePreviewHref(opts: {
  mapId: PagePreviewMapId;
  lat: number;
  lng: number;
  zoom?: number;
  selection?: PagePreviewSelection;
}): string | null {
  const { mapId, lat, lng, selection } = opts;
  if (!isPreviewLatLng(lat, lng)) return null;
  const zoom = opts.zoom ?? defaultPreviewZoom(mapId);
  if (!Number.isFinite(zoom)) return null;
  const preset = mapId === 'backcountry' ? 'hike' : mapId === 'fishing' ? 'fish' : mapId;
  const params = new URLSearchParams({
    lng: String(lng),
    lat: String(lat),
    zoom: String(zoom),
    preset,
  });
  if (selection?.id) params.set(selection.kind, selection.id);
  return `/map?${params.toString()}`;
}

export function pointsNear<T extends { id: string; lat: number; lng: number }>(
  origin: { lat: number; lng: number },
  points: readonly T[],
  radiusM = PAGE_PREVIEW_RADIUS_M,
  cap = PAGE_PREVIEW_NEAR_CAP,
): T[] {
  if (!isPreviewLatLng(origin.lat, origin.lng)) return [];
  const radiusMi = radiusM / METERS_PER_MILE;
  return points
    .filter((point) => isPreviewLatLng(point.lat, point.lng))
    .map((point) => ({ point, distanceMi: milesBetween(origin.lat, origin.lng, point.lat, point.lng) }))
    .filter((row) => row.distanceMi <= radiusMi)
    .sort((a, b) => a.distanceMi - b.distanceMi || a.point.id.localeCompare(b.point.id))
    .slice(0, cap)
    .map((row) => row.point);
}

/** Nearby weather-map pins from the static config (no network). */
export function weatherPreviewPins(lat: number, lng: number): PagePreviewPin[] {
  const pins: PagePreviewPin[] = [];
  for (const object of weatherMapObjectsFromConfig()) {
    const point = pointFromGeometry(object.geometry);
    if (!point) continue;
    pins.push({ id: object.id, lat: point.lat, lng: point.lng });
  }
  return pointsNear({ lat, lng }, pins);
}

/**
 * Nearby fishing pins from the curated shore-spot list only (no USGS, no viewport GIS).
 * Mountain gauges usually have none nearby; saltwater pages get the other Staten Island spots.
 */
export function fishingPreviewPins(lat: number, lng: number): PagePreviewPin[] {
  const pins = SHORE_SPOTS.map((spot) => ({ id: spot.slug, lat: spot.lat, lng: spot.lon }));
  return pointsNear({ lat, lng }, pins);
}

function simplifyLine(coords: [number, number][], max = 32): [number, number][] {
  if (coords.length <= max) return coords;
  const stride = Math.ceil((coords.length - 1) / (max - 1));
  const out: [number, number][] = [];
  for (let i = 0; i < coords.length - 1; i += stride) out.push(coords[i]!);
  const last = coords[coords.length - 1]!;
  if (out.length === 0 || out[out.length - 1] !== last) out.push(last);
  return out;
}

/** Community map marks already loaded with `loadMapDataNear` (viewer-aware, route ends cut). */
export function marksFromMapData(data: MapData): { pins: PagePreviewPin[]; lines: PagePreviewLine[] } {
  const pins: PagePreviewPin[] = [];
  for (const feature of data.points.features) {
    if (feature.geometry.type !== 'Point') continue;
    const [lng, lat] = feature.geometry.coordinates;
    if (typeof lng !== 'number' || typeof lat !== 'number' || !isPreviewLatLng(lat, lng)) continue;
    const props = feature.properties ?? {};
    const id = String(props.trackId || props.href || `${lng},${lat}`);
    pins.push({ id, lat, lng });
  }
  const lines: PagePreviewLine[] = [];
  for (const feature of data.lines.features) {
    if (feature.geometry.type !== 'LineString') continue;
    const coords = feature.geometry.coordinates as [number, number][];
    if (coords.length < 2) continue;
    const props = feature.properties ?? {};
    const id = String(props.trackId || props.href || `line-${lines.length}`);
    lines.push({ id, coordinates: simplifyLine(coords) });
  }
  return {
    pins: pins.slice(0, PAGE_PREVIEW_NEAR_CAP),
    lines: lines.slice(0, PAGE_PREVIEW_NEAR_CAP),
  };
}

export function webMercatorPx(lng: number, lat: number, zoom: number): { x: number; y: number } {
  const clamped = Math.max(-85.05112878, Math.min(85.05112878, lat));
  const scale = TILE_SIZE * 2 ** zoom;
  const x = ((lng + 180) / 360) * scale;
  const sinLat = Math.sin((clamped * Math.PI) / 180);
  const y = (0.5 - Math.log((1 + sinLat) / (1 - sinLat)) / (4 * Math.PI)) * scale;
  return { x, y };
}

export type PreviewTile = {
  z: number;
  x: number;
  y: number;
  left: number;
  top: number;
  url: string;
};

export type PreviewTileView = {
  zoom: number;
  width: number;
  height: number;
  left: number;
  top: number;
  tiles: PreviewTile[];
};

function usaTopoUrl(z: number, x: number, y: number): string {
  return USA_TOPO_TILES.replace('{z}', String(z)).replace('{x}', String(x)).replace('{y}', String(y));
}

/** Integer zoom, clamped to what USA Topo actually serves. */
export function previewTileZoom(zoom: number): number {
  const rounded = Math.round(zoom);
  if (!Number.isFinite(rounded)) return PAGE_PREVIEW_ZOOM.community;
  return Math.min(USA_TOPO_TILE_MAX_ZOOM, Math.max(0, rounded));
}

export function tilesForPreview(
  lng: number,
  lat: number,
  zoom: number,
  width = PAGE_PREVIEW_WIDTH,
  height = PAGE_PREVIEW_HEIGHT,
): PreviewTileView {
  const z = previewTileZoom(zoom);
  const center = webMercatorPx(lng, lat, z);
  const left = center.x - width / 2;
  const top = center.y - height / 2;
  const x0 = Math.floor(left / TILE_SIZE);
  const y0 = Math.floor(top / TILE_SIZE);
  const x1 = Math.floor((left + width - 1) / TILE_SIZE);
  const y1 = Math.floor((top + height - 1) / TILE_SIZE);
  const max = 2 ** z;
  const tiles: PreviewTile[] = [];
  for (let ty = y0; ty <= y1; ty += 1) {
    if (ty < 0 || ty >= max) continue;
    for (let tx = x0; tx <= x1; tx += 1) {
      const wrappedX = ((tx % max) + max) % max;
      tiles.push({
        z,
        x: wrappedX,
        y: ty,
        left: tx * TILE_SIZE - left,
        top: ty * TILE_SIZE - top,
        url: usaTopoUrl(z, wrappedX, ty),
      });
    }
  }
  return { zoom: z, width, height, left, top, tiles };
}

export function projectToPreview(
  lng: number,
  lat: number,
  view: Pick<PreviewTileView, 'zoom' | 'left' | 'top' | 'width' | 'height'>,
): { x: number; y: number; visible: boolean } {
  const point = webMercatorPx(lng, lat, view.zoom);
  const x = point.x - view.left;
  const y = point.y - view.top;
  const pad = 8;
  const visible = x >= -pad && y >= -pad && x <= view.width + pad && y <= view.height + pad;
  return { x, y, visible };
}

export function isSamePreviewPoint(
  a: { lat: number; lng: number },
  b: { lat: number; lng: number },
  epsilon = 1e-5,
): boolean {
  return Math.abs(a.lat - b.lat) < epsilon && Math.abs(a.lng - b.lng) < epsilon;
}
