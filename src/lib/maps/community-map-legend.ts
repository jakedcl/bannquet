import { MAP_GROUPS, type MapGroup } from '@/lib/activities';
import { NEUTRAL_PIN_COLOR } from '@/lib/maps/map';
import { PIN_DOT_FILL } from '@/lib/maps/map-pin-dot';
import {
  communityLegendId,
  communityLegendLabel,
  type CommunityLegendLayer,
} from '@/lib/maps/objects/legend';
import type { MapLegendGroupId, MapObject } from '@/lib/maps/objects/types';
import type { ExploreFilters, ItemKind } from '@/lib/maps/map-explore';
import type { MapLegendRowBase, MapLegendSwatch } from '@/lib/maps/map-legend';

export const COMMUNITY_MAP_LEGEND_ID = 'community';

export function communityMapLegendSwatch(id: MapLegendGroupId): MapLegendSwatch {
  if (id === 'photos') {
    return { kind: 'dot', color: '#1a1a1a', ring: true };
  }
  if (id === 'routes' || id.startsWith('route-group:')) {
    const group: MapGroup =
      id === 'routes' ? 'foot' : (id.slice('route-group:'.length) as MapGroup);
    const meta = MAP_GROUPS[group];
    return {
      kind: 'line',
      color: meta?.color ?? MAP_GROUPS.foot.color,
      dashed: group === 'foot',
    };
  }
  if (id === 'pins' || id.startsWith('pin:')) {
    return { kind: 'dot', color: id === 'pins' ? NEUTRAL_PIN_COLOR : PIN_DOT_FILL };
  }
  return { kind: 'dot', color: PIN_DOT_FILL };
}

function kindLegendOn(filters: ExploreFilters, kind: ItemKind): boolean {
  return filters.kinds.length === 0 || filters.kinds.includes(kind);
}

export function communityMapLegendRowChecked(id: MapLegendGroupId, filters: ExploreFilters): boolean {
  if (filters.kinds.length === 0) return true;
  if (id === 'photos') return filters.kinds.includes('photo');
  if (id === 'routes') return filters.kinds.includes('route');
  if (id.startsWith('route-group:')) {
    if (!filters.kinds.includes('route')) return false;
    if (filters.groups.length === 0) return true;
    const group = id.slice('route-group:'.length) as MapGroup;
    return filters.groups.includes(group);
  }
  if (id === 'pins') return filters.kinds.includes('pin');
  if (id.startsWith('pin:')) {
    if (!filters.kinds.includes('pin')) return false;
    if (filters.pinKinds.length === 0) return true;
    return filters.pinKinds.includes(id.slice('pin:'.length));
  }
  return true;
}

export function buildCommunityMapLegendRows(
  objects: MapObject[],
  filters: ExploreFilters,
): MapLegendRowBase[] {
  const countById = new Map<MapLegendGroupId, number>();
  for (const object of objects) {
    const id = communityLegendId(object);
    if (!id) continue;
    countById.set(id, (countById.get(id) ?? 0) + 1);
  }

  const rows: MapLegendRowBase[] = [];

  const photos = countById.get('photos') ?? 0;
  if (photos > 0) {
    rows.push({
      id: 'photos',
      label: 'Photos',
      swatch: communityMapLegendSwatch('photos'),
      count: photos,
      checked: communityMapLegendRowChecked('photos', filters),
    });
  }

  const routeSubs: Array<{ id: MapLegendGroupId; label: string; count: number }> = [];
  for (const [id, count] of countById) {
    if (id.startsWith('route-group:')) {
      routeSubs.push({ id, label: communityLegendLabel(id as CommunityLegendLayer), count });
    }
  }
  const routesTotal =
    (countById.get('routes') ?? 0) +
    routeSubs.reduce((sum, row) => sum + row.count, 0);

  if (routesTotal > 0) {
    if (routeSubs.length <= 1) {
      rows.push({
        id: 'routes',
        label: 'Routes',
        swatch: communityMapLegendSwatch('routes'),
        count: routesTotal,
        checked: kindLegendOn(filters, 'route'),
      });
    } else {
      for (const sub of routeSubs.sort((a, b) => a.label.localeCompare(b.label))) {
        rows.push({
          id: sub.id,
          label: sub.label,
          swatch: communityMapLegendSwatch(sub.id),
          count: sub.count,
          checked: communityMapLegendRowChecked(sub.id, filters),
        });
      }
    }
  }

  const pinSubs: Array<{ id: MapLegendGroupId; label: string; count: number }> = [];
  for (const [id, count] of countById) {
    if (id.startsWith('pin:')) {
      pinSubs.push({ id, label: communityLegendLabel(id as CommunityLegendLayer), count });
    }
  }
  const pinsTotal = pinSubs.reduce((sum, row) => sum + row.count, 0);
  if (pinsTotal > 0) {
    if (pinSubs.length <= 1) {
      const only = pinSubs[0];
      rows.push({
        id: only?.id ?? 'pins',
        label: only?.label ?? 'Pins',
        swatch: communityMapLegendSwatch(only?.id ?? 'pins'),
        count: pinsTotal,
        checked: kindLegendOn(filters, 'pin'),
      });
    } else {
      for (const sub of pinSubs.sort((a, b) => a.label.localeCompare(b.label))) {
        rows.push({
          id: sub.id,
          label: sub.label,
          swatch: communityMapLegendSwatch(sub.id),
          count: sub.count,
          checked: communityMapLegendRowChecked(sub.id, filters),
        });
      }
    }
  }

  return rows;
}

export function defaultCommunityMapLegendRows(objects: MapObject[]): MapLegendRowBase[] {
  return buildCommunityMapLegendRows(objects, { kinds: [], groups: [], pinKinds: [], query: '' });
}
