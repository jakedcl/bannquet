import {
  BACKCOUNTRY_LEGEND_GROUPS,
  defaultBackcountryLegendEnabled,
} from '@/lib/maps/layers/backcountry-legend-controls';
import {
  BACKCOUNTRY_LEGEND_ENTRIES,
  BACKCOUNTRY_MORE_LEGEND_ENTRY_IDS,
  type BackcountryLegendEntry,
} from '@/lib/maps/layers/backcountry-meta';
import type { MapLegendGroupId } from '@/lib/maps/objects/types';
import type { MapHubSearchGroup } from '@/lib/maps/map-hub-search';
import {
  defaultCheckedLegendIds,
  loadMapLegendCheckedIds,
  type MapLegendGroupSpec,
  type MapLegendRowBase,
  type MapLegendSwatch,
  type StorageLike,
} from '@/lib/maps/map-legend';

export const BACKCOUNTRY_MAP_LEGEND_ID = 'backcountry';

export type BackcountryMapLegendGroupId = (typeof BACKCOUNTRY_LEGEND_GROUPS)[number]['id'];

export const BACKCOUNTRY_MAP_LEGEND_GROUP_SPECS: MapLegendGroupSpec[] = BACKCOUNTRY_LEGEND_GROUPS.map((group) => ({
  id: group.id,
  label: group.label,
}));

function legendGroupForEntryId(entryId: string): BackcountryMapLegendGroupId | null {
  const def = BACKCOUNTRY_LEGEND_GROUPS.find((group) => group.entryIds.includes(entryId as BackcountryLegendEntry['id']));
  return def?.id ?? null;
}

export function backcountryMapLegendSwatch(entry: BackcountryLegendEntry): MapLegendSwatch {
  if (entry.variant === 'line') {
    return { kind: 'line', color: entry.color, dashed: entry.id === 'trails' };
  }
  if (entry.variant === 'fill') {
    return { kind: 'fill', color: entry.color, borderColor: entry.color };
  }
  return { kind: 'dot', color: entry.color };
}

export function backcountryMapLegendRowChecked(
  entryId: string,
  enabled: ReadonlySet<MapLegendGroupId>,
): boolean {
  const group = legendGroupForEntryId(entryId);
  if (!group) return enabled.has(entryId);
  return enabled.has(entryId) && enabled.has(`group:${group}`);
}

export function buildBackcountryMapLegendRows(
  counts: Readonly<Record<string, number>>,
  enabled: ReadonlySet<MapLegendGroupId>,
): MapLegendRowBase[] {
  return BACKCOUNTRY_LEGEND_ENTRIES.map((entry) => {
    const group = legendGroupForEntryId(entry.id);
    return {
      id: entry.id,
      label: entry.label,
      swatch: backcountryMapLegendSwatch(entry),
      count: counts[entry.id] ?? 0,
      checked: backcountryMapLegendRowChecked(entry.id, enabled),
      group: group ?? undefined,
      more: BACKCOUNTRY_MORE_LEGEND_ENTRY_IDS.has(entry.id),
    };
  });
}

export function defaultBackcountryMapLegendRows(counts: Readonly<Record<string, number>> = {}): MapLegendRowBase[] {
  return buildBackcountryMapLegendRows(counts, defaultBackcountryLegendEnabled());
}

/** Hub search buckets align with legend group headers (trails / land / sites). */
export function backcountryHubSearchGroupAllowed(
  enabled: ReadonlySet<MapLegendGroupId>,
  hubGroup: Extract<MapHubSearchGroup, 'backcountry_trails' | 'backcountry_land' | 'backcountry_sites'>,
): boolean {
  if (hubGroup === 'backcountry_trails') return enabled.has('group:trails');
  if (hubGroup === 'backcountry_land') return enabled.has('group:land');
  return enabled.has('group:sites');
}

export function backcountryLegendEnabledFromCheckedRowIds(
  rows: readonly MapLegendRowBase[],
  checked: ReadonlySet<string>,
): Set<MapLegendGroupId> {
  const enabled = new Set<MapLegendGroupId>();
  for (const row of rows) {
    if (!checked.has(row.id)) continue;
    enabled.add(row.id as MapLegendGroupId);
    if (row.group) enabled.add(`group:${row.group}` as MapLegendGroupId);
  }
  return enabled;
}

/**
 * Every row id the backcountry legend has ever saved, and the control that covers it now. The two trail rows became
 * one `trails` row; the other eight rows kept their ids. A test walks this list so no old row is lost.
 */
export const BACKCOUNTRY_LEGACY_LEGEND_IDS: Readonly<Record<string, string>> = {
  trail: 'trails',
  at_trail: 'trails',
  public_land: 'public_land',
  shelter: 'shelter',
  hut: 'hut',
  campsite: 'campsite',
  firetower: 'firetower',
  trailhead: 'trailhead',
  parking: 'parking',
  vista: 'vista',
  water_source: 'water_source',
};

const BACKCOUNTRY_LEGEND_ROW_IDS = new Set(BACKCOUNTRY_LEGEND_ENTRIES.map((entry) => entry.id));

/** Saved checked ids → current row ids (legacy trail rows merge into `trails`; current ids pass through). */
export function migrateBackcountryLegendIds(saved: Iterable<string>): Set<string> {
  const next = new Set<string>();
  for (const id of saved) {
    if (BACKCOUNTRY_LEGEND_ROW_IDS.has(id as BackcountryLegendEntry['id'])) {
      next.add(id);
      continue;
    }
    const mapped = BACKCOUNTRY_LEGACY_LEGEND_IDS[id];
    if (mapped) next.add(mapped);
  }
  return next;
}

/** The checked row ids to start with: saved state (migrated) or the defaults when nothing valid is saved. */
export function resolveBackcountryLegendCheckedIds(
  rows: readonly MapLegendRowBase[],
  storage?: StorageLike,
): Set<string> {
  const defaults = defaultCheckedLegendIds(rows);
  const saved = loadMapLegendCheckedIds(BACKCOUNTRY_MAP_LEGEND_ID, defaults, undefined, storage);
  const migrated = migrateBackcountryLegendIds(saved);
  return new Set([...migrated].filter((id) => BACKCOUNTRY_LEGEND_ROW_IDS.has(id as BackcountryLegendEntry['id'])));
}
