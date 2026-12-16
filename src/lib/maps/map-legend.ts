export type MapLegendSwatch =
  | { kind: 'dot'; color: string; ring?: boolean }
  | { kind: 'line'; color: string; dashed?: boolean }
  | { kind: 'fill'; color: string; borderColor?: string }
  | { kind: 'gradient'; stops: readonly string[] };

export type MapLegendRowBase<TSwatch = MapLegendSwatch> = {
  id: string;
  label: string;
  swatch: TSwatch;
  count?: number | string;
  checked: boolean;
  group?: string;
  loading?: boolean;
  /** A sub-item of the row above it, drawn indented. */
  indent?: boolean;
  /** When true, the row sits in the legend's collapsed More section. */
  more?: boolean;
};

export type MapLegendGroupSpec = {
  id: string;
  label: string;
  defaultOpen?: boolean;
};

export type MapLegendSection<TRow extends MapLegendRowBase<unknown> = MapLegendRowBase> = {
  id: string;
  label: string | null;
  defaultOpen: boolean;
  rows: TRow[];
};

export type StorageLike = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

export const MAP_LEGEND_STORAGE_PREFIX = 'bannquet:map-legend:';
export const DEFAULT_UNGROUPED_SECTION_ID = '__ungrouped__';

export function mapLegendStorageKey(mapId: string): string {
  return `${MAP_LEGEND_STORAGE_PREFIX}${mapId}`;
}

/** Group legend rows into ordered sections, preserving ungrouped rows first when mixed. */
export function groupMapLegendRows<TRow extends MapLegendRowBase<unknown>>(
  rows: readonly TRow[],
  groups?: readonly MapLegendGroupSpec[],
): MapLegendSection<TRow>[] {
  if (rows.length === 0) return [];

  const ungrouped: TRow[] = [];
  const byGroup = new Map<string, TRow[]>();

  for (const row of rows) {
    if (!row.group) {
      ungrouped.push(row);
      continue;
    }
    const bucket = byGroup.get(row.group);
    if (bucket) {
      bucket.push(row);
    } else {
      byGroup.set(row.group, [row]);
    }
  }

  const sections: MapLegendSection<TRow>[] = [];

  if (ungrouped.length > 0) {
    sections.push({
      id: DEFAULT_UNGROUPED_SECTION_ID,
      label: null,
      defaultOpen: true,
      rows: ungrouped,
    });
  }

  const seenGroups = new Set<string>();

  if (groups && groups.length > 0) {
    for (const group of groups) {
      const groupRows = byGroup.get(group.id);
      if (!groupRows || groupRows.length === 0) continue;
      seenGroups.add(group.id);
      const isFirstGroupSection = sections.length === 0;
      sections.push({
        id: group.id,
        label: group.label,
        defaultOpen: group.defaultOpen ?? isFirstGroupSection,
        rows: groupRows,
      });
    }
  }

  for (const [groupId, groupRows] of byGroup) {
    if (seenGroups.has(groupId)) continue;
    const isFirstGroupSection = sections.length === 0;
    sections.push({
      id: groupId,
      label: groupId,
      defaultOpen: isFirstGroupSection,
      rows: groupRows,
    });
  }

  return sections;
}

/** Flatten grouped legend rows into one list, keeping the section order. */
export function flattenMapLegendRows<TRow extends MapLegendRowBase<unknown>>(
  rows: readonly TRow[],
  groups?: readonly MapLegendGroupSpec[],
): TRow[] {
  return groupMapLegendRows(rows, groups).flatMap((section) => section.rows);
}

/** Extract the set of row IDs whose `checked` flag is true. */
export function defaultCheckedLegendIds(
  rows: readonly Pick<MapLegendRowBase<unknown>, 'id' | 'checked'>[],
): Set<string> {
  const checked = new Set<string>();
  for (const row of rows) {
    if (row.checked) checked.add(row.id);
  }
  return checked;
}

/** Return a new row array with `checked` derived from `checkedIds`. */
export function applyCheckedLegendIds<TRow extends Pick<MapLegendRowBase<unknown>, 'id' | 'checked'>>(
  rows: readonly TRow[],
  checkedIds: ReadonlySet<string>,
): TRow[] {
  return rows.map((row) => ({
    ...row,
    checked: checkedIds.has(row.id),
  }));
}

/** Toggle a single row ID in a checked set, returning a new Set. */
export function toggleLegendRowId(checkedIds: ReadonlySet<string>, id: string): Set<string> {
  const next = new Set(checkedIds);
  if (next.has(id)) {
    next.delete(id);
  } else {
    next.add(id);
  }
  return next;
}

/** Explicitly set a single row ID as checked or unchecked, returning a new Set. */
export function setLegendRowChecked(
  checkedIds: ReadonlySet<string>,
  id: string,
  checked: boolean,
): Set<string> {
  const next = new Set(checkedIds);
  if (checked) {
    next.add(id);
  } else {
    next.delete(id);
  }
  return next;
}

/** Set all rows belonging to `groupId` as checked or unchecked, returning a new Set. */
export function setLegendGroupChecked(
  checkedIds: ReadonlySet<string>,
  rows: readonly Pick<MapLegendRowBase<unknown>, 'id' | 'group'>[],
  groupId: string,
  checked: boolean,
): Set<string> {
  const next = new Set(checkedIds);
  for (const row of rows) {
    if (row.group !== groupId) continue;
    if (checked) {
      next.add(row.id);
    } else {
      next.delete(row.id);
    }
  }
  return next;
}

function resolveStorage(storage?: StorageLike): StorageLike | null {
  if (storage) return storage;
  try {
    return typeof localStorage !== 'undefined' ? localStorage : null;
  } catch {
    return null;
  }
}

/**
 * Load persisted checked legend row IDs for `mapId`, falling back to `defaultChecked`
 * when storage is unavailable, throws, is empty (`null`), or contains invalid JSON.
 * An explicitly saved empty array (`[]`) is preserved as an empty set.
 */
/**
 * Read persisted legend ids without substituting defaults.
 * `null` when the key is missing or the value is not a string array.
 */
export function readMapLegendStoredIds(mapId: string, storage?: StorageLike): string[] | null {
  try {
    const store = resolveStorage(storage);
    if (!store) return null;
    const raw = store.getItem(mapLegendStorageKey(mapId));
    if (raw === null) return null;
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return null;
    const ids: string[] = [];
    for (const item of parsed) {
      if (typeof item === 'string') ids.push(item);
    }
    return ids;
  } catch {
    return null;
  }
}

export function loadMapLegendCheckedIds(
  mapId: string,
  defaultChecked: ReadonlySet<string> | readonly string[],
  validIds?: ReadonlySet<string>,
  storage?: StorageLike,
): Set<string> {
  const fallback = () => {
    const base = new Set(defaultChecked);
    if (!validIds) return base;
    return new Set([...base].filter((id) => validIds.has(id)));
  };

  try {
    const store = resolveStorage(storage);
    if (!store) return fallback();

    const raw = store.getItem(mapLegendStorageKey(mapId));
    if (raw === null) return fallback();

    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return fallback();

    const next = new Set<string>();
    for (const item of parsed) {
      if (typeof item !== 'string') continue;
      if (validIds && !validIds.has(item)) continue;
      next.add(item);
    }
    return next;
  } catch {
    return fallback();
  }
}

/**
 * Merge a rows list's default checked states with persisted IDs for `mapId`.
 * Filters out stale IDs not present in `rows` and falls back to `rows`'s default
 * `checked` flags if nothing valid is stored or storage fails.
 */
export function resolveMapLegendCheckedIds(
  mapId: string,
  rows: readonly Pick<MapLegendRowBase<unknown>, 'id' | 'checked'>[],
  storage?: StorageLike,
): Set<string> {
  const validIds = new Set(rows.map((row) => row.id));
  const defaults = defaultCheckedLegendIds(rows);
  return loadMapLegendCheckedIds(mapId, defaults, validIds, storage);
}

/** Persist checked legend row IDs for `mapId` in `localStorage`. Returns false on failure. */
export function saveMapLegendCheckedIds(
  mapId: string,
  checkedIds: ReadonlySet<string> | readonly string[],
  storage?: StorageLike,
): boolean {
  try {
    const store = resolveStorage(storage);
    if (!store) return false;
    store.setItem(mapLegendStorageKey(mapId), JSON.stringify([...checkedIds]));
    return true;
  } catch {
    return false;
  }
}

/** Remove persisted legend state for `mapId`. Returns false on failure. */
export function clearMapLegendCheckedIds(mapId: string, storage?: StorageLike): boolean {
  try {
    const store = resolveStorage(storage);
    if (!store) return false;
    store.removeItem(mapLegendStorageKey(mapId));
    return true;
  } catch {
    return false;
  }
}
