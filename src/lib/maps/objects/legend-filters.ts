import type { ExploreFilters, ItemKind } from '@/lib/maps/map-explore';
import { toggleGroupFilter, toggleKindFilter, togglePinKindFilter } from '@/lib/maps/map-explore';
import { MAP_GROUPS, type MapGroup } from '@/lib/activities';
import type { MapLegendGroupId } from './types';

const COMMUNITY_KINDS: ItemKind[] = ['photo', 'route', 'pin'];

function allKindsOn(state: ExploreFilters): boolean {
  return !state.excludeAll && state.kinds.length === 0;
}

function kindOn(state: ExploreFilters, kind: ItemKind): boolean {
  return allKindsOn(state) || state.kinds.includes(kind);
}

/** Legend row checked → when every kind is on, turning one off enables the other kinds only. */
function toggleCommunityKindLegend(state: ExploreFilters, kind: ItemKind): ExploreFilters {
  if (state.excludeAll) {
    return { ...emptyExploreWithoutExclude(), kinds: [kind] };
  }
  if (kindOn(state, kind)) {
    if (allKindsOn(state)) {
      const kinds = COMMUNITY_KINDS.filter((item) => item !== kind);
      return {
        ...state,
        kinds,
        groups: kind === 'route' ? [] : state.groups,
        activities: kind === 'route' ? [] : state.activities,
        pinKinds: kind === 'pin' ? [] : state.pinKinds,
      };
    }
    return toggleKindFilter(state, kind);
  }
  if (state.kinds.length === 0) return state;
  const kinds = state.kinds.includes(kind) ? state.kinds : [...state.kinds, kind];
  if (kinds.length === COMMUNITY_KINDS.length) {
    return { ...state, kinds: [], groups: [], activities: [], pinKinds: [] };
  }
  return { ...state, kinds };
}

function emptyExploreWithoutExclude(): ExploreFilters {
  return { kinds: [], groups: [], activities: [], pinKinds: [], query: '' };
}

function allMapGroups(): MapGroup[] {
  return Object.keys(MAP_GROUPS) as MapGroup[];
}

function routeGroupOn(state: ExploreFilters, group: MapGroup): boolean {
  if (!kindOn(state, 'route')) return false;
  if (allKindsOn(state) || state.groups.length === 0) return true;
  return state.groups.includes(group);
}

function pinChipOn(state: ExploreFilters, pinKind: string): boolean {
  if (!kindOn(state, 'pin')) return false;
  if (allKindsOn(state) || state.pinKinds.length === 0) return true;
  return state.pinKinds.includes(pinKind);
}

/**
 * Checked legend ids → explore filter pills. A kind is on when its own id is checked (`photos`, `routes`, `pins`)
 * or any of its sub ids is (`route-group:foot`, `pin:Camp`), because the saved ids hold only the sub ids when a
 * kind has several. Sub ids narrow the kind to those; the kind's own id means all of it.
 */
export function exploreFiltersFromLegendEnabled(enabled: ReadonlySet<MapLegendGroupId>): ExploreFilters {
  const pinSubs = [...enabled].filter((id) => id.startsWith('pin:'));
  const routeSubs = [...enabled].filter((id) => id.startsWith('route-group:'));

  const kinds: ItemKind[] = [];
  if (enabled.has('photos')) kinds.push('photo');
  if (enabled.has('routes') || routeSubs.length > 0) kinds.push('route');
  if (enabled.has('pins') || pinSubs.length > 0) kinds.push('pin');

  const groups: MapGroup[] = [];
  if (!enabled.has('routes')) {
    for (const group of allMapGroups()) {
      if (enabled.has(`route-group:${group}`)) groups.push(group);
    }
  }

  const pinKinds = enabled.has('pins') ? [] : pinSubs.map((id) => id.slice('pin:'.length));

  return { kinds, groups, activities: [], pinKinds, query: '' };
}

export function toggleCommunityLegendFilter(
  filters: ExploreFilters,
  id: MapLegendGroupId,
  /** Pin kind labels on the map; needed to turn one chip off while the rest stay on. */
  pinKindsOnMap: readonly string[] = [],
): ExploreFilters {
  if (id === 'photos') return toggleCommunityKindLegend(filters, 'photo');
  if (id === 'routes') return toggleCommunityKindLegend(filters, 'route');
  if (id === 'pins') return toggleCommunityKindLegend(filters, 'pin');
  if (id.startsWith('route-group:')) {
    const group = id.slice('route-group:'.length) as MapGroup;
    if (routeGroupOn(filters, group)) {
      if (allKindsOn(filters)) {
        return { ...filters, kinds: ['route'], groups: allMapGroups().filter((item) => item !== group) };
      }
      if (!filters.kinds.includes('route')) {
        return { ...filters, kinds: ['route'], groups: [group] };
      }
      if (filters.groups.length === 0) {
        return { ...filters, groups: allMapGroups().filter((item) => item !== group) };
      }
      return toggleGroupFilter(filters, group);
    }
    if (!filters.kinds.includes('route')) {
      return { ...filters, kinds: ['route'], groups: [group] };
    }
    return toggleGroupFilter(filters, group);
  }
  if (id.startsWith('pin:') && id !== 'pins') {
    const pinKind = id.slice('pin:'.length);
    if (pinChipOn(filters, pinKind)) {
      if (allKindsOn(filters)) {
        const pinKinds = pinKindsOnMap.filter((label) => label !== pinKind);
        return { ...filters, kinds: ['photo', 'route', 'pin'], pinKinds };
      }
      if (!filters.kinds.includes('pin')) {
        return { ...filters, kinds: ['pin'], pinKinds: [pinKind] };
      }
      if (filters.pinKinds.length === 0) {
        const pinKinds = pinKindsOnMap.filter((label) => label !== pinKind);
        return { ...filters, pinKinds };
      }
      return togglePinKindFilter(filters, pinKind);
    }
    if (!filters.kinds.includes('pin')) {
      return { ...filters, kinds: ['pin'], pinKinds: [pinKind] };
    }
    return togglePinKindFilter(filters, pinKind);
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
  }
  return enabled;
}