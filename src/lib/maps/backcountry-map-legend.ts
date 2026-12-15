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
  mapLegendStorageKey,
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
/** Row ids removed from the legend; saved toggles and `?layers=` entries are ignored. */
export const BACKCOUNTRY_DROPPED_LEGEND_IDS = new Set(['other_member_pins']);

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

/** Legend rows existed before `park_boundary`; upgrading old saves turns that row on once. */
export const BACKCOUNTRY_LEGEND_STORAGE_VERSION = 2;

export type BackcountryLegendStored = {
  v: typeof BACKCOUNTRY_LEGEND_STORAGE_VERSION;
  ids: string[];
};

function resolveStorage(storage?: StorageLike): StorageLike | null {
  if (storage) return storage;
  try {
    return typeof localStorage !== 'undefined' ? localStorage : null;
  } catch {
    return null;
  }
}

function filterToCurrentLegendIds(ids: Iterable<string>): Set<string> {
  const migrated = migrateBackcountryLegendIds(ids);
  return new Set([...migrated].filter((id) => BACKCOUNTRY_LEGEND_ROW_IDS.has(id as BackcountryLegendEntry['id'])));
}

type BackcountryLegendBlob =
  | { kind: 'missing' }
  | { kind: 'legacy'; ids: readonly string[] }
  | { kind: 'versioned'; version: number; ids: readonly string[] };

function readBackcountryLegendBlob(storage?: StorageLike): BackcountryLegendBlob {
  try {
    const store = resolveStorage(storage);
    if (!store) return { kind: 'missing' };
    const raw = store.getItem(mapLegendStorageKey(BACKCOUNTRY_MAP_LEGEND_ID));
    if (raw === null) return { kind: 'missing' };
    const parsed: unknown = JSON.parse(raw);
    if (Array.isArray(parsed)) return { kind: 'legacy', ids: parsed };
    if (parsed && typeof parsed === 'object' && 'ids' in parsed && Array.isArray((parsed as BackcountryLegendStored).ids)) {
      const record = parsed as BackcountryLegendStored & { v?: number };
      return { kind: 'versioned', version: record.v ?? 1, ids: record.ids };
    }
    return { kind: 'missing' };
  } catch {
    return { kind: 'missing' };
  }
}

function needsParkBoundaryUpgrade(blob: BackcountryLegendBlob): boolean {
  return blob.kind === 'legacy' || (blob.kind === 'versioned' && blob.version < BACKCOUNTRY_LEGEND_STORAGE_VERSION);
}

/** Persist versioned backcountry legend checked row ids. */
export function saveBackcountryLegendCheckedIds(
  checkedIds: ReadonlySet<string> | readonly string[],
  storage?: StorageLike,
): boolean {
  try {
    const store = resolveStorage(storage);
    if (!store) return false;
    const ids = [...checkedIds].filter((id) => BACKCOUNTRY_LEGEND_ROW_IDS.has(id as BackcountryLegendEntry['id']));
    const payload: BackcountryLegendStored = { v: BACKCOUNTRY_LEGEND_STORAGE_VERSION, ids };
    store.setItem(mapLegendStorageKey(BACKCOUNTRY_MAP_LEGEND_ID), JSON.stringify(payload));
    return true;
  } catch {
    return false;
  }
}

/** Saved checked ids → current row ids (legacy trail rows merge into `trails`; current ids pass through). */
export function migrateBackcountryLegendIds(saved: Iterable<string>): Set<string> {
  const next = new Set<string>();
  for (const id of saved) {
    if (BACKCOUNTRY_DROPPED_LEGEND_IDS.has(id)) continue;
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
  const blob = readBackcountryLegendBlob(storage);
  if (blob.kind === 'missing') return new Set(defaults);

  let checked = filterToCurrentLegendIds(blob.ids);
  let shouldPersist = false;

  if (needsParkBoundaryUpgrade(blob)) {
    if (!checked.has('park_boundary')) checked = new Set(checked).add('park_boundary');
    shouldPersist = true;
  }

  if (shouldPersist) saveBackcountryLegendCheckedIds(checked, storage);
  return checked;
}
