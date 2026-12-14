import type { StorageLike } from '@/lib/maps/map-legend';

export const MAP_LEGEND_MORE_OPEN_PREFIX = 'bannquet:map-legend-more-open:';

export function mapLegendMoreOpenKey(mapId: string): string {
  return `${MAP_LEGEND_MORE_OPEN_PREFIX}${mapId}`;
}

function resolveStorage(storage?: StorageLike): StorageLike | null {
  if (storage) return storage;
  try {
    return typeof localStorage !== 'undefined' ? localStorage : null;
  } catch {
    return null;
  }
}

/** Saved open state for the legend's More section, or `null` when nothing valid is saved. */
export function loadMapLegendMoreOpen(mapId: string, storage?: StorageLike): boolean | null {
  try {
    const raw = resolveStorage(storage)?.getItem(mapLegendMoreOpenKey(mapId));
    if (raw === '1') return true;
    if (raw === '0') return false;
  } catch {
    /* storage blocked */
  }
  return null;
}

/** More is collapsed by default so the primary rows stay visible on phones. */
export function defaultLegendMoreOpen(): boolean {
  return false;
}

export function saveMapLegendMoreOpen(mapId: string, open: boolean, storage?: StorageLike): boolean {
  try {
    const store = resolveStorage(storage);
    if (!store) return false;
    store.setItem(mapLegendMoreOpenKey(mapId), open ? '1' : '0');
    return true;
  } catch {
    return false;
  }
}

export function splitLegendRowsByMore<TRow extends { more?: boolean }>(
  rows: readonly TRow[],
): { main: TRow[]; more: TRow[] } {
  const main: TRow[] = [];
  const more: TRow[] = [];
  for (const row of rows) {
    if (row.more) more.push(row);
    else main.push(row);
  }
  return { main, more };
}