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

/** Auto-hide delay for zoom/3D hint notices and the compact map credits box. */
export const MAP_OVERLAY_AUTO_HIDE_MS = 1000;

/** Fade length; matches `--motion` in `src/app/styles/motion.css`. */
export const MAP_OVERLAY_FADE_MS = 160;

/** Collapse MapLibre's compact attribution to the small (i) button. */
export function collapseCompactAttribution(el: Element): void {
  el.classList.remove('maplibregl-compact-show');
  el.removeAttribute('open');
}

/**
 * After `delayMs`, collapse the compact credits box once. A tap on the (i) button
 * cancels the timer so the box still opens and closes by hand.
 */
export function scheduleCompactAttributionCollapse(
  root: ParentNode,
  delayMs: number = MAP_OVERLAY_AUTO_HIDE_MS,
): () => void {
  const el = root.querySelector('.maplibregl-ctrl-attrib');
  if (!el) return () => {};

  let cancelled = false;
  const onUserClick = () => {
    cancelled = true;
  };
  const button = el.querySelector('.maplibregl-ctrl-attrib-button, summary');
  button?.addEventListener('click', onUserClick);

  const timer = setTimeout(() => {
    button?.removeEventListener('click', onUserClick);
    if (!cancelled) collapseCompactAttribution(el);
  }, delayMs);

  return () => {
    cancelled = true;
    clearTimeout(timer);
    button?.removeEventListener('click', onUserClick);
  };
}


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

/** Fired on `window` when a map popup opens under the bottom stack (legend or layers panel). */
export const MAP_POPUP_COVERED_EVENT = 'bannquet:map-popup-covered';

type Box = { left: number; right: number; top: number; bottom: number };

/** True when two boxes share any area (touching edges do not count). */
export function boxesOverlap(a: Box, b: Box): boolean {
  return a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
}
