import type { ExploreFilters, ItemKind } from '@/lib/maps/map-explore';
import { toggleGroupFilter, toggleKindFilter, togglePinKindFilter } from '@/lib/maps/map-explore';
import { MAP_GROUPS, type MapGroup } from '@/lib/activities';
import type { MapLegendGroupId } from './types';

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
    for (const group of Object.keys(MAP_GROUPS) as MapGroup[]) {
      if (enabled.has(`route-group:${group}`)) groups.push(group);
    }
  }

  const pinKinds = enabled.has('pins') ? [] : pinSubs.map((id) => id.slice('pin:'.length));

  return { kinds, groups, activities: [], pinKinds, query: '' };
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