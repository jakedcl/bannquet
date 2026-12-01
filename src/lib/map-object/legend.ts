import { ACTIVITY_META, MAP_GROUPS, isActivity, mapGroupForActivity, type MapGroup } from '@/lib/activities';
import { ADK_IMPORT_SOURCE } from '@/lib/adk-pins/constants';
import { hasMapLocation } from './location';
import type { ExploreFilters, ItemKind } from '@/lib/map-explore';
import type { MapLegendGroupId, MapLegendToggle, MapObject } from './types';

export type CommunityLegendLayer =
  | 'photos'
  | 'routes'
  | 'adk-pins'
  | `pin:${string}`
  | `adk-pin:${string}`
  | `route-group:${MapGroup}`;

export function communityLegendId(object: MapObject): CommunityLegendLayer | null {
  if (!hasMapLocation(object)) return null;
  if (object.type === 'photo') return 'photos';
  if (object.type === 'route') {
    const activity = object.status;
    if (activity && isActivity(activity)) {
      const group = mapGroupForActivity(activity);
      return `route-group:${group}`;
    }
    return 'routes';
  }
  if (object.type === 'pin') {
    if (object.pinImportSource === ADK_IMPORT_SOURCE) {
      const label = object.adkTypeLabel?.trim() || 'Pin';
      return `adk-pin:${label}`;
    }
    const label = object.status?.trim() || 'Pin';
    return `pin:${label}`;
  }
  return null;
}

export function communityLegendLabel(id: CommunityLegendLayer): string {
  if (id === 'photos') return 'Photos';
  if (id === 'routes') return 'Routes';
  if (id.startsWith('route-group:')) {
    const group = id.slice('route-group:'.length) as MapGroup;
    return MAP_GROUPS[group]?.label ?? 'Routes';
  }
  if (id.startsWith('pin:')) return id.slice('pin:'.length);
  if (id === 'adk-pins') return 'Old adk pins';
  if (id.startsWith('adk-pin:')) return id.slice('adk-pin:'.length);
  return id;
}

function routeActivity(object: MapObject): string | null {
  return object.type === 'route' ? object.status : null;
}

export function communityLegendGroups(
  objects: MapObject[],
  enabled: ReadonlySet<MapLegendGroupId>,
): MapLegendToggle[] {
  const counts = new Map<MapLegendGroupId, number>();
  for (const object of objects) {
    const id = communityLegendId(object);
    if (!id) continue;
    counts.set(id, (counts.get(id) ?? 0) + 1);
  }
  const routeGroups = new Set<MapGroup>();
  for (const object of objects) {
    if (object.type !== 'route' || !hasMapLocation(object)) continue;
    const activity = routeActivity(object);
    if (activity && isActivity(activity)) routeGroups.add(mapGroupForActivity(activity));
  }

  const toggles: MapLegendToggle[] = [];
  if ((counts.get('photos') ?? 0) > 0) {
    toggles.push({
      id: 'photos',
      label: 'Photos',
      count: counts.get('photos') ?? 0,
      enabled: enabled.has('photos'),
    });
  }
  const routeTotal = [...counts.entries()]
    .filter(([id]) => id === 'routes' || id.startsWith('route-group:'))
    .reduce((sum, [, n]) => sum + n, 0);
  if (routeTotal > 0) {
    toggles.push({
      id: 'routes',
      label: 'Routes',
      count: routeTotal,
      enabled: enabled.has('routes'),
    });
    for (const group of Object.keys(MAP_GROUPS) as MapGroup[]) {
      if (!routeGroups.has(group)) continue;
      const subId = `route-group:${group}` as MapLegendGroupId;
      const subCount = counts.get(subId) ?? 0;
      if (subCount === 0) continue;
      toggles.push({
        id: subId,
        label: MAP_GROUPS[group].label,
        count: subCount,
        enabled: enabled.has(subId),
      });
    }
  }
  const pinKinds = [...counts.entries()]
    .filter(([id]) => id.startsWith('pin:'))
    .sort((a, b) => a[0].localeCompare(b[0]));
  const pinTotal = pinKinds.reduce((sum, [, n]) => sum + n, 0);
  if (pinTotal > 0) {
    toggles.push({
      id: 'pins',
      label: 'Pins',
      count: pinTotal,
      enabled: enabled.has('pins'),
    });
    for (const [id, count] of pinKinds) {
      toggles.push({
        id,
        label: communityLegendLabel(id as CommunityLegendLayer),
        count,
        enabled: enabled.has(id),
      });
    }
  }
  return toggles;
}

function kindLegendOn(filters: ExploreFilters, kind: ItemKind): boolean {
  return filters.kinds.length === 0 || filters.kinds.includes(kind);
}

/** Legend rows for the layers menu, synced with explore filter pills. */
export function communityLegendGroupsFromFilters(
  objects: MapObject[],
  filters: ExploreFilters,
): MapLegendToggle[] {
  const countById = new Map<MapLegendGroupId, number>();
  for (const object of objects) {
    const id = communityLegendId(object);
    if (!id) continue;
    countById.set(id, (countById.get(id) ?? 0) + 1);
  }

  const toggles: MapLegendToggle[] = [];
  const photos = countById.get('photos') ?? 0;
  if (photos > 0) {
    toggles.push({
      id: 'photos',
      label: 'Photos',
      count: photos,
      enabled: kindLegendOn(filters, 'photo'),
    });
  }

  let routes = 0;
  const routeSubs: Array<{ id: MapLegendGroupId; label: string; count: number }> = [];
  for (const [id, count] of countById) {
    if (id === 'routes' || id.startsWith('route-group:')) routes += count;
    if (id.startsWith('route-group:')) {
      routeSubs.push({ id, label: communityLegendLabel(id as CommunityLegendLayer), count });
    }
  }
  if (routes > 0) {
    toggles.push({
      id: 'routes',
      label: 'Routes',
      count: routes,
      enabled: kindLegendOn(filters, 'route'),
    });
    if (routeSubs.length > 1) {
      for (const sub of routeSubs.sort((a, b) => a.label.localeCompare(b.label))) {
        toggles.push({
          id: sub.id,
          label: sub.label,
          count: sub.count,
          enabled: kindLegendOn(filters, 'route') && (filters.groups.length === 0 || filters.groups.includes(sub.id.slice('route-group:'.length) as MapGroup)),
        });
      }
    }
  }

  let pins = 0;
  const pinSubs: Array<{ id: MapLegendGroupId; label: string; count: number }> = [];
  for (const [id, count] of countById) {
    if (id.startsWith('pin:')) {
      pins += count;
      pinSubs.push({ id, label: communityLegendLabel(id as CommunityLegendLayer), count });
    }
  }
  if (pins > 0) {
    toggles.push({
      id: 'pins',
      label: 'Pins',
      count: pins,
      enabled: kindLegendOn(filters, 'pin'),
    });
    if (pinSubs.length > 1) {
      for (const sub of pinSubs.sort((a, b) => a.label.localeCompare(b.label))) {
        const label = sub.id.slice('pin:'.length);
        toggles.push({
          id: sub.id,
          label: sub.label,
          count: sub.count,
          enabled: kindLegendOn(filters, 'pin') && (filters.pinKinds.length === 0 || filters.pinKinds.includes(label)),
        });
      }
    }
  }

  let adk = 0;
  const adkSubs: Array<{ id: MapLegendGroupId; label: string; count: number }> = [];
  for (const [id, count] of countById) {
    if (id.startsWith('adk-pin:')) {
      adk += count;
      adkSubs.push({ id, label: communityLegendLabel(id as CommunityLegendLayer), count });
    }
  }
  if (adk > 0) {
    toggles.push({
      id: 'adk-pins',
      label: 'Old adk pins',
      count: adk,
      enabled: kindLegendOn(filters, 'pin') && !filters.hideAdkPins,
    });
    if (adkSubs.length > 1) {
      for (const sub of adkSubs.sort((a, b) => a.label.localeCompare(b.label))) {
        const label = sub.id.slice('adk-pin:'.length);
        toggles.push({
          id: sub.id,
          label: sub.label,
          count: sub.count,
          enabled:
            kindLegendOn(filters, 'pin')
            && !filters.hideAdkPins
            && (filters.adkPinTypes.length === 0 || filters.adkPinTypes.includes(label)),
        });
      }
    }
  }

  return toggles;
}

export function objectMatchesLegendToggle(object: MapObject, enabled: ReadonlySet<MapLegendGroupId>): boolean {
  if (!hasMapLocation(object)) return false;
  const id = communityLegendId(object);
  if (!id) return true;
  if (id === 'photos' || id === 'routes') {
    return enabled.has(id);
  }
  if (id.startsWith('route-group:')) {
    if (!enabled.has('routes')) return false;
    return enabled.has('routes') && (enabled.has(id) || !enabledHasRouteSubgroups(enabled));
  }
  if (id.startsWith('pin:')) {
    if (!enabled.has('pins')) return false;
    return enabled.has('pins') && (enabled.has(id) || !enabledHasPinSubgroups(enabled));
  }
  if (id.startsWith('adk-pin:')) {
    if (!enabled.has('adk-pins')) return false;
    return enabled.has('adk-pins') && (enabled.has(id) || !enabledHasAdkPinSubgroups(enabled));
  }
  return true;
}

function enabledHasRouteSubgroups(enabled: ReadonlySet<MapLegendGroupId>): boolean {
  for (const id of enabled) {
    if (id.startsWith('route-group:')) return true;
  }
  return false;
}

function enabledHasPinSubgroups(enabled: ReadonlySet<MapLegendGroupId>): boolean {
  for (const id of enabled) {
    if (id.startsWith('pin:') && id !== 'pins') return true;
  }
  return false;
}

function enabledHasAdkPinSubgroups(enabled: ReadonlySet<MapLegendGroupId>): boolean {
  for (const id of enabled) {
    if (id.startsWith('adk-pin:')) return true;
  }
  return false;
}

/** Default: every legend group that has data is on. */
export function defaultCommunityLegendEnabled(objects: MapObject[]): Set<MapLegendGroupId> {
  const out = new Set<MapLegendGroupId>();
  for (const object of objects) {
    const id = communityLegendId(object);
    if (!id) continue;
    out.add(id);
    if (id.startsWith('route-group:')) out.add('routes');
    if (id.startsWith('pin:')) out.add('pins');
    if (id.startsWith('adk-pin:')) out.add('adk-pins');
    if (id === 'photos' || id === 'routes') out.add(id);
  }
  return out;
}

export function activityLegendLabel(activity: string | null): string {
  if (activity && isActivity(activity)) return ACTIVITY_META[activity].label;
  return 'Route';
}