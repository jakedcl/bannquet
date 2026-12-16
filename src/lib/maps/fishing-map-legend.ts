import { defaultFishingLegendEnabled } from '@/lib/maps/layers/fishing-legend-controls';
import {
  FISHING_LEGEND_ENTRIES,
  FISHING_LEGEND_ROWS,
  type FishingLegendEntry,
  type FishingLegendRowId,
  fishingLegendRowEntries,
} from '@/lib/maps/layers/fishing-meta';
import type { MapLegendGroupId } from '@/lib/maps/objects/types';
import type { MapHubSearchGroup } from '@/lib/maps/map-hub-search';
import {
  mapLegendStorageKey,
  type MapLegendGroupSpec,
  type MapLegendRowBase,
  type MapLegendSwatch,
  type StorageLike,
} from '@/lib/maps/map-legend';
import { FISHING_MORE_ROW_IDS } from '@/lib/maps/registry/derive-fishing';

export const FISHING_MAP_LEGEND_ID = 'fishing';

const DEPTH_GRADIENT_STOPS = ['#0a3d5c', '#1a6b8a', '#4a9ab8'] as const;

/** The legend is eight plain rows by meaning, so there are no group headings. */
export const FISHING_MAP_LEGEND_GROUP_SPECS: MapLegendGroupSpec[] = [];

export function fishingMapLegendSwatch(entry: FishingLegendEntry): MapLegendSwatch {
  if (entry.variant === 'depth') {
    return { kind: 'gradient', stops: DEPTH_GRADIENT_STOPS };
  }
  if (entry.variant === 'line') {
    const dashed =
      entry.id.includes('stream') ||
      entry.id === 'special_regulation' ||
      entry.id === 'restricted_stream' ||
      entry.id === 'usgs_flow';
    return { kind: 'line', color: entry.color, dashed };
  }
  if (entry.variant === 'fill') {
    return { kind: 'fill', color: entry.color };
  }
  if (entry.variant === 'ring') {
    return { kind: 'dot', color: entry.color, ring: true };
  }
  return { kind: 'dot', color: entry.color };
}

export function buildFishingMapLegendRows(
  counts: Readonly<Record<string, number>>,
  enabled: ReadonlySet<MapLegendGroupId>,
): MapLegendRowBase[] {
  return FISHING_LEGEND_ROWS.map((row) => {
    const swatchEntry = FISHING_LEGEND_ENTRIES.find((entry) => entry.id === row.swatchEntryId);
    return {
      id: row.id,
      label: row.label,
      swatch: swatchEntry ? fishingMapLegendSwatch(swatchEntry) : { kind: 'dot', color: 'transparent' },
      count: counts[row.id] ?? 0,
      checked: enabled.has(row.id),
      more: FISHING_MORE_ROW_IDS.has(row.id),
    };
  });
}

export function defaultFishingMapLegendRows(counts: Readonly<Record<string, number>> = {}): MapLegendRowBase[] {
  return buildFishingMapLegendRows(counts, defaultFishingLegendEnabled());
}

/** Hub search group is shown only when a legend row that draws it is on. Saltwater search follows the Ocean row. */
export function fishingHubSearchGroupAllowed(
  enabled: ReadonlySet<MapLegendGroupId>,
  hubGroup: Extract<MapHubSearchGroup, 'freshwater' | 'saltwater'>,
): boolean {
  if (hubGroup === 'saltwater') return enabled.has('ocean');
  return FISHING_LEGEND_ROWS.some((row) => row.id !== 'ocean' && enabled.has(row.id));
}

export function fishingLegendEnabledFromCheckedRowIds(
  rows: readonly MapLegendRowBase[],
  checked: ReadonlySet<string>,
): Set<MapLegendGroupId> {
  const enabled = new Set<MapLegendGroupId>();
  for (const row of rows) {
    if (checked.has(row.id)) enabled.add(row.id as MapLegendGroupId);
  }
  return enabled;
}

const ROW_ID_SET = new Set<string>(FISHING_LEGEND_ROWS.map((row) => row.id));

/** Old legend entry id -> the row that now carries it (every catalog entry that has a row). */
const ROW_BY_OLD_ID = new Map<string, FishingLegendRowId>(
  FISHING_LEGEND_ROWS.flatMap((row) =>
    fishingLegendRowEntries(row.id).map((entry) => [entry.id, row.id] as const),
  ),
);
ROW_BY_OLD_ID.set('fishing_access', 'access');
ROW_BY_OLD_ID.set('parking', 'angler_parking');

/**
 * Saved choices from the old 33-row legend (`bannquet:map-legend:fishing` held the checked entry ids) become
 * the new rows: a row is on when any of the entries it now carries was on, so nothing the visitor had showing
 * disappears. A list that already holds row ids is left alone, and so is an empty list ("everything off").
 */
export function fishingLegendRowIdsFromSavedIds(saved: readonly string[]): string[] {
  if (saved.some((id) => ROW_ID_SET.has(id))) return saved.filter((id) => ROW_ID_SET.has(id));
  const on = new Set<FishingLegendRowId>();
  for (const id of saved) {
    const row = ROW_BY_OLD_ID.get(id);
    if (row) on.add(row);
  }
  return FISHING_LEGEND_ROWS.filter((row) => on.has(row.id)).map((row) => row.id);
}

/**
 * Rewrites the saved checked list in place when it still holds old entry ids. Returns true when it wrote.
 * (`bannquet:map-legend-open:fishing` holds only "1" or "0", so it needs no migration.)
 */
export function migrateFishingLegendStorage(storage?: StorageLike): boolean {
  try {
    const store = storage ?? (typeof localStorage !== 'undefined' ? localStorage : null);
    if (!store) return false;
    const key = mapLegendStorageKey(FISHING_MAP_LEGEND_ID);
    const raw = store.getItem(key);
    if (raw === null) return false;
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return false;
    const ids = parsed.filter((item): item is string => typeof item === 'string');
    if (ids.length === 0 || ids.every((id) => ROW_ID_SET.has(id))) return false;
    store.setItem(key, JSON.stringify(fishingLegendRowIdsFromSavedIds(ids)));
    return true;
  } catch {
    return false;
  }
}

// The map screen reads the saved list as soon as it mounts, and drops ids it does not know, so the old ids are
// converted when this module loads in the browser (before any effect runs).
if (typeof window !== 'undefined') migrateFishingLegendStorage();
