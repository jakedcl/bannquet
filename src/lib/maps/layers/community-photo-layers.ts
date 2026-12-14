import type { Map as MlMap } from 'maplibre-gl';
import {
  MAP_PIN_HALO_COLOR,
  mapPinCircleLayout,
  mapPinHitCirclePaint,
  mapPinSortKey,
} from '@/lib/maps/map-pin-style';
import { thumbSrc, type MapItem } from '@/lib/maps/map-explore';

export const COMMUNITY_PHOTOS = 'explore-photos';
export const PHOTO_HIT = 'explore-photo-hit';
export const PHOTO_RING = 'explore-photo-ring';
export const PHOTO_ICON = 'explore-photo-icon';

export const COMMUNITY_PHOTO_LAYERS = [PHOTO_HIT, PHOTO_RING, PHOTO_ICON] as const;

const PHOTO_PLACEHOLDER = 'explore-photo-placeholder';

function photoIconId(id: string): string {
  return `explore-photo-${id}`;
}

export function communityPhotoGeoJson(
  items: Array<{ kind: string; id: string; lng: number; lat: number; plottable: boolean }>,
): GeoJSON.FeatureCollection {
  return {
    type: 'FeatureCollection',
    features: items
      .filter((item) => item.kind === 'photo' && item.plottable && thumbSrc(item as MapItem, 96))
      .map((item) => ({
        type: 'Feature',
        id: item.id,
        geometry: { type: 'Point', coordinates: [item.lng, item.lat] },
        properties: {
          id: item.id,
          icon: photoIconId(item.id),
          sortKey: 40,
        },
      })),
  };
}

export function addCommunityPhotoLayers(map: MlMap): void {
  if (map.getSource(COMMUNITY_PHOTOS)) return;
  map.addSource(COMMUNITY_PHOTOS, {
    type: 'geojson',
    data: { type: 'FeatureCollection', features: [] },
    promoteId: 'id',
  });
  const layout = mapPinCircleLayout('sortKey');
  map.addLayer({
    id: PHOTO_HIT,
    type: 'circle',
    source: COMMUNITY_PHOTOS,
    layout,
    paint: mapPinHitCirclePaint(6),
  });
  map.addLayer({
    id: PHOTO_RING,
    type: 'circle',
    source: COMMUNITY_PHOTOS,
    layout,
    paint: {
      'circle-color': '#3d4f5f',
      'circle-radius': [
        'interpolate',
        ['linear'],
        ['zoom'],
        4,
        2.5,
        9,
        5,
        13,
        6.5,
        16,
        7.5,
      ],
      'circle-stroke-width': ['interpolate', ['linear'], ['zoom'], 4, 1, 12, 2],
      'circle-stroke-color': MAP_PIN_HALO_COLOR,
      'circle-opacity': 0.95,
    },
  });
  map.addLayer({
    id: PHOTO_ICON,
    type: 'symbol',
    source: COMMUNITY_PHOTOS,
    layout: {
      'icon-image': ['coalesce', ['get', 'icon'], PHOTO_PLACEHOLDER],
      'icon-size': ['interpolate', ['linear'], ['zoom'], 9, 0.2, 12, 0.26, 15, 0.32],
      'icon-allow-overlap': true,
      'icon-ignore-placement': true,
      'symbol-sort-key': mapPinSortKey('sortKey'),
    },
    paint: {
      'icon-opacity': ['step', ['zoom'], 0, 10, 1],
    },
  });
  void ensurePhotoPlaceholder(map);
}

async function ensurePhotoPlaceholder(map: MlMap): Promise<void> {
  if (map.hasImage(PHOTO_PLACEHOLDER)) return;
  const size = 24;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.fillStyle = '#5a6d7d';
  ctx.fillRect(0, 0, size, size);
  ctx.strokeStyle = '#fffefb';
  ctx.lineWidth = 2;
  ctx.strokeRect(1, 1, size - 2, size - 2);
  const bitmap = await createImageBitmap(canvas);
  if (!map.hasImage(PHOTO_PLACEHOLDER)) {
    map.addImage(PHOTO_PLACEHOLDER, bitmap);
  }
}

const loadingIcons = new WeakMap<MlMap, Set<string>>();

/** Loads thumb images for in-view photos into the map sprite (GPU symbols). */
export function syncCommunityPhotoIcons(
  map: MlMap,
  items: Array<{ kind: string; id: string; thumb: string | null; image: string | null; width: number | null; height: number | null }>,
): void {
  if (!map.getSource(COMMUNITY_PHOTOS)) return;
  let pending = loadingIcons.get(map);
  if (!pending) {
    pending = new Set();
    loadingIcons.set(map, pending);
  }
  for (const item of items) {
    if (item.kind !== 'photo') continue;
    const url = thumbSrc(item as MapItem, 128);
    if (!url) continue;
    const id = photoIconId(item.id);
    if (map.hasImage(id) || pending.has(id)) continue;
    pending.add(id);
    void map
      .loadImage(url)
      .then((image) => {
        if (!map.hasImage(id)) map.addImage(id, image.data);
      })
      .catch(() => {
        /* thumb failed; ring layer still shows */
      })
      .finally(() => {
        pending?.delete(id);
      });
  }
}