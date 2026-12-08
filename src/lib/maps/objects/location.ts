import type { MapObject, MapObjectGeometry } from './types';

/** Shown in side lists when an item has no coordinates to plot. */
export const NO_MAP_LOCATION_LABEL = 'No map location';

export function isFiniteCoord(value: number): boolean {
  return Number.isFinite(value) && Math.abs(value) <= 180;
}

export function pointFromGeometry(geometry: MapObjectGeometry): { lng: number; lat: number } | null {
  if (geometry.kind !== 'point') return null;
  const { lng, lat } = geometry;
  if (!isFiniteCoord(lng) || !isFiniteCoord(lat) || Math.abs(lat) > 90) return null;
  return { lng, lat };
}

/** True when the object should draw on the map (never list-only hiding). */
export function hasMapLocation(object: MapObject): boolean {
  if (object.locationKind === 'none' || object.linkOnly) return false;
  if (object.locationKind === 'point') {
    return pointFromGeometry(object.geometry) !== null;
  }
  if (object.locationKind === 'line') {
    return object.geometry.kind === 'line' && object.geometry.coordinates.length >= 2;
  }
  if (object.locationKind === 'polygon') {
    return object.geometry.kind === 'polygon' && object.geometry.coordinates.some((ring) => ring.length >= 3);
  }
  return false;
}

/** Side list may include link-only / unlocated rows when it is obvious they have no map pin. */
export function eligibleForSideList(object: MapObject): boolean {
  return hasMapLocation(object) || object.locationKind === 'none' || object.linkOnly;
}

export function sideListLocationNote(object: MapObject): string | null {
  if (hasMapLocation(object)) return null;
  if (!eligibleForSideList(object)) return null;
  return NO_MAP_LOCATION_LABEL;
}