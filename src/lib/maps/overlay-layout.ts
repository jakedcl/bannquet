/**
 * Rules for the shared map overlay layout (`MapOverlayLayout`), as plain functions so they can be tested.
 *
 * Every map (community, weather, fishing, backcountry) draws its overlays into the same slots instead of
 * positioning them by hand:
 *   notices  (top-left)      status text such as "Zoom in for access sites"
 *   controls (top-right)     zoom, Layers, 3D
 *   stack    (bottom)        Layers panel (phones), Legend, dock (replay controls, pile strip); stacks upward from
 *                            just above the search sheet, so panels can never sit under it
 *   sheet    (bottom, phones) the search sheet
 * z-index and offsets live in `src/app/styles/map-overlay.css` and nowhere else.
 */
import type { SnapName } from '@/lib/sheet-snap';
import type { StorageLike } from '@/lib/maps/map-legend';

/** The panels that open from a button. On phones only one of them is open at a time. */
export type PrimaryPanel = 'layers' | 'legend';

export type OpenPanels = { layers: boolean; legend: boolean };

export const CLOSED_PANELS: OpenPanels = { layers: false, legend: false };

/**
 * Opening a panel on a phone closes the other one (they share the bottom stack). On desktop they sit in
 * different corners, so both may stay open.
 */
export function setPanelOpen(current: OpenPanels, panel: PrimaryPanel, open: boolean, phone: boolean): OpenPanels {
  if (current[panel] === open) return current;
  if (!open) return { ...current, [panel]: false };
  return phone ? { ...CLOSED_PANELS, [panel]: true } : { ...current, [panel]: true };
}

/**
 * Phones: with the search sheet raised above its resting height (half or full), the panels close so the
 * sheet never covers one. Desktop has no sheet.
 */
export function panelsAllowed(snap: SnapName, phone: boolean): boolean {
  return !phone || snap === 'peek';
}

export function enforceSheet(current: OpenPanels, snap: SnapName, phone: boolean): OpenPanels {
  if (panelsAllowed(snap, phone)) return current;
  return current.layers || current.legend ? CLOSED_PANELS : current;
}

/** Notices stay visible next to the raised sheet, but the stack is hidden when the sheet fills the screen. */
export function stackVisible(snap: SnapName, phone: boolean): boolean {
  return !phone || snap !== 'full';
}

/** Legend open/closed is its own key; `bannquet:map-legend:<mapId>` already holds the checked rows. */
export const MAP_LEGEND_OPEN_PREFIX = 'bannquet:map-legend-open:';

export function mapLegendOpenKey(mapId: string): string {
  return `${MAP_LEGEND_OPEN_PREFIX}${mapId}`;
}

function resolveStorage(storage?: StorageLike): StorageLike | null {
  if (storage) return storage;
  try {
    return typeof localStorage !== 'undefined' ? localStorage : null;
  } catch {
    return null;
  }
}

/** Saved open state, or `null` when nothing valid is saved or storage throws (the caller picks the default). */
export function loadMapLegendOpen(mapId: string, storage?: StorageLike): boolean | null {
  try {
    const raw = resolveStorage(storage)?.getItem(mapLegendOpenKey(mapId));
    if (raw === '1') return true;
    if (raw === '0') return false;
  } catch {
    /* storage blocked */
  }
  return null;
}

/** Without a saved choice: open on desktop, a closed chip on phones (the map is the hero). */
export function defaultLegendOpen(phone: boolean): boolean {
  return !phone;
}

export function saveMapLegendOpen(mapId: string, open: boolean, storage?: StorageLike): boolean {
  try {
    const store = resolveStorage(storage);
    if (!store) return false;
    store.setItem(mapLegendOpenKey(mapId), open ? '1' : '0');
    return true;
  } catch {
    return false;
  }
}
