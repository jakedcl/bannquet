import { MAP_GROUPS, type MapGroup } from '@/lib/activities';
import { PIN_DOT_FILL } from '@/lib/maps/map-pin-dot';
import {
  communityLegendId,
  communityLegendLabel,
  type CommunityLegendLayer,
} from '@/lib/maps/objects/legend';
import { exploreFiltersFromLegendEnabled } from '@/lib/maps/objects/legend-filters';
import type { MapLegendGroupId, MapObject } from '@/lib/maps/objects/types';
import { emptyFilters, type ExploreFilters, type ItemKind } from '@/lib/maps/map-explore';
import {
  loadMapLegendCheckedIds,
  type MapLegendRowBase,
  type MapLegendSwatch,
  type StorageLike,
} from '@/lib/maps/map-legend';
import { PIN_KIND_LABELS, PIN_KINDS } from '@/lib/pin-kinds';

export const COMMUNITY_MAP_LEGEND_ID = 'community';

/** Crew-uploaded pins on `/map` (distinct from route colours and official POI pins). */
export const COMMUNITY_MEMBER_PIN_COLOR = '#6b5040';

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
      dashed: group === 'foot' || group === 'run',
    };
  }
  if (id === 'pins' || id.startsWith('pin:')) {
    return {
      kind: 'dot',
      color: id === 'pins' ? COMMUNITY_MEMBER_PIN_COLOR : PIN_DOT_FILL,
      ring: id === 'pins',
    };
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

/**
 * The legend's rows: Photos, the route groups (one Routes row when only one group is on the map), and Pins as a
 * parent row with one indented row per pin kind.
 */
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

  const chips = communityPinChips(objects, filters);
  if (chips.length > 0) {
    rows.push({
      id: 'pins',
      label: 'Pins',
      swatch: communityMapLegendSwatch('pins'),
      count: chips.reduce((sum, chip) => sum + chip.count, 0),
      checked: communityMapLegendRowChecked('pins', filters),
    });
    for (const chip of chips) {
      rows.push({
        id: chip.id,
        label: chip.label,
        swatch: communityMapLegendSwatch(chip.id),
        count: chip.count,
        checked: chip.checked,
        indent: true,
      });
    }
  }

  return rows;
}

export function defaultCommunityMapLegendRows(objects: MapObject[]): MapLegendRowBase[] {
  return buildCommunityMapLegendRows(objects, emptyFilters);
}

/* ---- Pin kind chips ------------------------------------------------------- */

export type CommunityPinChip = {
  /** `pin:<label>`, the same id the legend row had, so saved state and filters line up. */
  id: string;
  label: string;
  count: number;
  checked: boolean;
};

const PIN_LABEL_ORDER: string[] = PIN_KINDS.map((kind) => PIN_KIND_LABELS[kind]);

/**
 * One chip per pin kind that has a pin on the map (trailhead, camp, water, view, hazard, put-in, parking, crag,
 * other), in the pin form's order. A label the form does not know sorts last.
 */
export function communityPinChips(objects: MapObject[], filters: ExploreFilters): CommunityPinChip[] {
  const counts = new Map<string, number>();
  for (const object of objects) {
    const id = communityLegendId(object);
    if (!id || !id.startsWith('pin:')) continue;
    counts.set(id, (counts.get(id) ?? 0) + 1);
  }
  const rank = (label: string) => {
    const at = PIN_LABEL_ORDER.indexOf(label);
    return at === -1 ? PIN_LABEL_ORDER.length : at;
  };
  return [...counts.entries()]
    .map(([id, count]) => ({ id, label: id.slice('pin:'.length), count }))
    .sort((a, b) => rank(a.label) - rank(b.label) || a.label.localeCompare(b.label))
    .map((chip) => ({ ...chip, checked: communityMapLegendRowChecked(chip.id, filters) }));
}

/* ---- Saved state and old ids ---------------------------------------------- */

/** The ids saved for the map: the checked legend rows plus the checked pin chips (the same ids the old legend saved). */
export function communityCheckedIds(objects: MapObject[], filters: ExploreFilters): string[] {
  return [
    ...buildCommunityMapLegendRows(objects, filters).filter((row) => row.checked).map((row) => row.id),
  ];
}

/** Every id the community legend has ever had: Photos, Routes, each route group, Pins and each pin kind. */
export function communityLegacyLegendIds(): string[] {
  return [
    'photos',
    'routes',
    ...(Object.keys(MAP_GROUPS) as MapGroup[]).map((group) => `route-group:${group}`),
    'pins',
    ...PIN_LABEL_ORDER.map((label) => `pin:${label}`),
  ];
}

export type CommunityControl = {
  /** `legend-row` is a row in the Legend; `pin-chips` is the pin kind chip row. */
  control: 'legend-row' | 'pin-chips';
  /** The current row or chip ids that now carry the old id's job. */
  ids: string[];
};

/**
 * Which control covers an old legend id now. Photos and routes stay legend rows (a lone route group shows as one
 * Routes row); Pins and every pin kind are chips. Null means nothing on the map has that id any more.
 */
export function communityControlForLegacyId(id: string, objects: MapObject[]): CommunityControl | null {
  const rowIds = defaultCommunityMapLegendRows(objects).map((row) => row.id);
  const chipIds = communityPinChips(objects, emptyFilters).map((chip) => chip.id);
  const isRoute = (rowId: string) => rowId === 'routes' || rowId.startsWith('route-group:');

  if (id === 'pins') return chipIds.length > 0 ? { control: 'pin-chips', ids: chipIds } : null;
  if (id.startsWith('pin:')) return chipIds.includes(id) ? { control: 'pin-chips', ids: [id] } : null;
  if (id === 'photos') return rowIds.includes(id) ? { control: 'legend-row', ids: [id] } : null;
  if (id === 'routes') {
    const routeIds = rowIds.filter(isRoute);
    return routeIds.length > 0 ? { control: 'legend-row', ids: routeIds } : null;
  }
  if (id.startsWith('route-group:')) {
    if (rowIds.includes(id)) return { control: 'legend-row', ids: [id] };
    if (rowIds.includes('routes')) return { control: 'legend-row', ids: ['routes'] };
  }
  return null;
}

/**
 * The filters saved for the community map, or null when nothing narrows the map (nothing saved, or everything on).
 * Reads the same storage key the legend always used. Old saves hold the pin kinds as `pin:<label>` ids, which are
 * the chip ids now, so they load unchanged; a `routes` or `pins` id from a map that had one group or one kind is
 * widened to the rows and chips that exist today.
 */
export function resolveCommunityLegendFilters(
  objects: MapObject[],
  storage?: StorageLike,
): ExploreFilters | null {
  const rows = defaultCommunityMapLegendRows(objects);
  const chips = communityPinChips(objects, emptyFilters);
  const groupRowIds = rows.filter((row) => row.id.startsWith('route-group:')).map((row) => row.id);
  // The Pins parent row is derived from its pin kinds, so it is not an id of its own here.
  const known = new Set([...rows.map((row) => row.id).filter((id) => id !== 'pins'), ...chips.map((chip) => chip.id)]);
  if (known.size === 0) return null;

  const allIds = new Set([...known, ...communityLegacyLegendIds()]);
  const saved = loadMapLegendCheckedIds(COMMUNITY_MAP_LEGEND_ID, known, allIds, storage);

  const next = new Set<string>();
  const anyRoute = saved.has('routes') || [...saved].some((id) => id.startsWith('route-group:'));
  if (saved.has('photos')) next.add('photos');
  if (anyRoute) {
    if (groupRowIds.length === 0) next.add('routes');
    else if (saved.has('routes')) groupRowIds.forEach((id) => next.add(id));
    else groupRowIds.filter((id) => saved.has(id)).forEach((id) => next.add(id));
  }
  for (const chip of chips) {
    if (saved.has('pins') || saved.has(chip.id)) next.add(chip.id);
  }

  const sameAsDefault = next.size === known.size && [...next].every((id) => known.has(id));
  if (sameAsDefault) return null;
  return exploreFiltersFromLegendEnabled(next as ReadonlySet<MapLegendGroupId>);
}

/** Checked legend row ids (e.g. from `?layers=`) → explore filters for the community map. */
export function communityExploreFiltersFromCheckedIds(
  objects: MapObject[],
  checked: ReadonlySet<string>,
): ExploreFilters {
  const rows = defaultCommunityMapLegendRows(objects);
  const chips = communityPinChips(objects, emptyFilters);
  const groupRowIds = rows.filter((row) => row.id.startsWith('route-group:')).map((row) => row.id);

  const next = new Set<string>();
  const anyRoute = checked.has('routes') || [...checked].some((id) => id.startsWith('route-group:'));
  if (checked.has('photos')) next.add('photos');
  if (anyRoute) {
    if (groupRowIds.length === 0) next.add('routes');
    else if (checked.has('routes')) groupRowIds.forEach((id) => next.add(id));
    else groupRowIds.filter((id) => checked.has(id)).forEach((id) => next.add(id));
  }
  for (const chip of chips) {
    if (checked.has('pins') || checked.has(chip.id)) next.add(chip.id);
  }
  return exploreFiltersFromLegendEnabled(next as ReadonlySet<MapLegendGroupId>);
}
