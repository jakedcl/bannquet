import type { ExploreFilters, ItemKind } from '@/lib/map-explore';
import {
  toggleAdkPinTypeFilter,
  toggleGroupFilter,
  toggleHideAdkPins,
  toggleKindFilter,
  togglePinKindFilter,
} from '@/lib/map-explore';
import { MAP_GROUPS, type MapGroup } from '@/lib/activities';
import type { MapLegendGroupId } from './types';

/** Legend layer toggles → existing explore filter pills. */
export function exploreFiltersFromLegendEnabled(enabled: ReadonlySet<MapLegendGroupId>): ExploreFilters {
  const kinds: ItemKind[] = [];
  if (enabled.has('photos')) kinds.push('photo');
  if (enabled.has('routes')) kinds.push('route');
  if (enabled.has('pins')) kinds.push('pin');

  const groups: MapGroup[] = [];
  let routeSub = false;
  for (const id of enabled) {
    if (id.startsWith('route-group:')) routeSub = true;
  }
  if (enabled.has('routes') && routeSub) {
    for (const group of Object.keys(MAP_GROUPS) as MapGroup[]) {
      if (enabled.has(`route-group:${group}`)) groups.push(group);
    }
  }

  const pinKinds: string[] = [];
  let pinSub = false;
  for (const id of enabled) {
    if (id.startsWith('pin:') && id !== 'pins') pinSub = true;
  }
  if (enabled.has('pins') && pinSub) {
    for (const id of enabled) {
      if (id.startsWith('pin:') && id !== 'pins') pinKinds.push(id.slice('pin:'.length));
    }
  }

  const noKinds = kinds.length === 0;
  return {
    kinds: noKinds ? [] : kinds,
    groups,
    pinKinds,
    hideAdkPins: false,
    adkPinTypes: [],
    query: '',
  };
}

export function toggleCommunityLegendFilter(filters: ExploreFilters, id: MapLegendGroupId): ExploreFilters {
  if (id === 'photos') return toggleKindFilter(filters, 'photo');
  if (id === 'routes') return toggleKindFilter(filters, 'route');
  if (id === 'pins') return toggleKindFilter(filters, 'pin');
  if (id.startsWith('route-group:')) {
    const group = id.slice('route-group:'.length) as MapGroup;
    if (filters.kinds.length === 0) {
      return { ...filters, kinds: ['route'], groups: [group] };
    }
    return toggleGroupFilter(filters, group);
  }
  if (id.startsWith('pin:') && id !== 'pins') {
    const pinKind = id.slice('pin:'.length);
    if (filters.kinds.length === 0) {
      return { ...filters, kinds: ['pin'], pinKinds: [pinKind] };
    }
    return togglePinKindFilter(filters, pinKind);
  }
  if (id === 'adk-pins') {
    if (filters.kinds.length === 0) {
      return { ...filters, kinds: ['pin'], hideAdkPins: true };
    }
    return toggleHideAdkPins(filters);
  }
  if (id.startsWith('adk-pin:')) {
    const label = id.slice('adk-pin:'.length);
    if (filters.kinds.length === 0) {
      return { ...filters, kinds: ['pin'], adkPinTypes: [label] };
    }
    return toggleAdkPinTypeFilter(filters, label);
  }
  return filters;
}

export function legendEnabledFromExploreFilters(filters: ExploreFilters): Set<MapLegendGroupId> {
  const enabled = new Set<MapLegendGroupId>();
  if (filters.kinds.length === 0) return enabled;

  if (filters.kinds.includes('photo')) enabled.add('photos');
  if (filters.kinds.includes('route')) {
    enabled.add('routes');
    for (const group of filters.groups) enabled.add(`route-group:${group}`);
  }
  if (filters.kinds.includes('pin')) {
    enabled.add('pins');
    for (const kind of filters.pinKinds) enabled.add(`pin:${kind}`);
    if (!filters.hideAdkPins) {
      enabled.add('adk-pins');
      for (const label of filters.adkPinTypes) enabled.add(`adk-pin:${label}`);
    }
  }
  return enabled;
}