import { type MapFeatureCollection } from '@/lib/posts';
import { ACTIVITY_META, isActivity, mapColorForActivity, type Activity } from '@/lib/activities';
import { ADK_IMPORT_SOURCE, adkImportTypeLabel } from '@/lib/adk-pins/constants';
import { NEUTRAL_PIN_COLOR } from '@/lib/map';
import type { MapObject, MapObjectGeometry } from './types';

const KIND_FROM_PROPS: Record<string, 'route' | 'photo' | 'pin'> = {
  route: 'route',
  photo: 'photo',
  pin: 'pin',
};

function str(value: unknown): string | null {
  if (value == null) return null;
  const next = String(value);
  return next.length > 0 ? next : null;
}

function idFromHref(href: string): string {
  return href.split('/').filter(Boolean).pop() ?? href;
}

function pointGeometry(lng: number, lat: number): MapObjectGeometry {
  return { kind: 'point', lng, lat };
}

/** GeoJSON from `loadMapData` → shared map objects (deduped). */
export function communityMapObjectsFromGeoJson(
  points: MapFeatureCollection,
  lines: MapFeatureCollection,
): MapObject[] {
  const objects: MapObject[] = [];
  const seen = new Set<string>();
  const lineByTrack = new Map<string, [number, number][]>();

  for (const feature of lines.features) {
    if (feature.geometry.type !== 'LineString') continue;
    const trackId = str(feature.properties?.trackId);
    if (!trackId) continue;
    lineByTrack.set(trackId, feature.geometry.coordinates);
  }

  for (const feature of points.features) {
    if (feature.geometry.type !== 'Point') continue;
    const props = feature.properties ?? {};
    const kind = KIND_FROM_PROPS[String(props.kind ?? '')];
    if (!kind) continue;
    const href = str(props.href) ?? '';
    const id = kind === 'route' ? (str(props.trackId) ?? idFromHref(href)) : idFromHref(href);
    const dedupe = `${kind}:${id}`;
    if (!id || seen.has(dedupe)) continue;
    seen.add(dedupe);

    const [lng, lat] = feature.geometry.coordinates;
    const activity = str(props.activity);
    const pinKind = kind === 'pin' ? str(props.category) : null;
    const pinImportSource = kind === 'pin' ? str(props.importSource) : null;
    const rawImportType = kind === 'pin' ? str(props.importType) : null;
    const adkTypeLabel =
      pinImportSource === ADK_IMPORT_SOURCE && rawImportType
        ? (str(props.adkTypeLabel) ?? adkImportTypeLabel(rawImportType))
        : null;
    const ownerLabel = str(props.who) ?? 'Friend';

    let locationKind: MapObject['locationKind'] = 'point';
    let geometry: MapObjectGeometry = pointGeometry(lng, lat);
    if (kind === 'route') {
      const coords = lineByTrack.get(id);
      if (coords && coords.length >= 2) {
        locationKind = 'line';
        geometry = { kind: 'line', coordinates: coords };
      }
    }

    const linkOnly = Boolean(props.linkOnly);
    if (linkOnly || Number.isNaN(lng) || Number.isNaN(lat)) {
      locationKind = 'none';
      geometry = { kind: 'none' };
    }

    objects.push({
      id,
      type: kind,
      name:
        str(props.title)
        ?? (kind === 'route' ? 'Route' : kind === 'pin' ? 'Pin' : 'Photo'),
      locationKind: linkOnly ? 'none' : locationKind,
      geometry,
      parentPlaceId: null,
      source: 'community',
      link: href,
      status: kind === 'route' ? activity : kind === 'pin' ? (pinKind ?? '') : null,
      linkOnly,
      updatedAt: str(props.date),
      owner: { id: ownerLabel, label: ownerLabel },
      pinImportSource,
      adkTypeLabel,
    });
  }

  return objects;
}

/** Pin dots for MapLibre clustering (photos stay as DOM markers). */
export function communityPinClusterGeoJson(
  items: Array<{ id: string; lng: number; lat: number; color: string; plottable: boolean; kind: string }>,
): GeoJSON.FeatureCollection {
  return {
    type: 'FeatureCollection',
    features: items
      .filter((item) => item.plottable && item.kind === 'pin')
      .map((item) => ({
        type: 'Feature',
        id: item.id,
        geometry: { type: 'Point', coordinates: [item.lng, item.lat] },
        properties: { id: item.id, color: item.color },
      })),
  };
}

export function communityRoutesGeoJson(
  objects: MapObject[],
  routeIds: ReadonlySet<string>,
): MapFeatureCollection {
  const features: MapFeatureCollection['features'] = [];
  for (const object of objects) {
    if (object.type !== 'route' || !routeIds.has(object.id)) continue;
    if (object.geometry.kind !== 'line') continue;
    const activity = object.status;
    features.push({
      type: 'Feature',
      geometry: { type: 'LineString', coordinates: object.geometry.coordinates },
      properties: {
        trackId: object.id,
        color: activity && isActivity(activity) ? mapColorForActivity(activity as Activity) : NEUTRAL_PIN_COLOR,
        title: object.name,
        who: object.owner?.label ?? 'Friend',
        date: object.updatedAt,
        activity,
        category: '',
        href: object.link,
      },
    });
  }
  return { type: 'FeatureCollection', features };
}

export function communityPhotoObjects(objects: MapObject[]): MapObject[] {
  return objects.filter((object) => object.type === 'photo');
}

export function communityTypeLabel(object: MapObject): string {
  if (object.type === 'photo') return 'Photo';
  if (object.type === 'pin') return object.status?.trim() || 'Pin';
  if (object.status && isActivity(object.status)) return ACTIVITY_META[object.status].label;
  return 'Route';
}