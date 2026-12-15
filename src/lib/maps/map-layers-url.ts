import type { MapTypeId } from '@/lib/maps/map-types';
import { mapLayerRegistryLegendRowIds } from '@/lib/maps/registry';

export const MAP_LAYERS_QUERY_PARAM = 'layers';

/** Comma-separated registry legend row ids, sorted, omitting unknown ids. */
export function encodeMapLayersParam(
  enabledIds: Iterable<string>,
  validIds: ReadonlySet<string>,
): string {
  return [...enabledIds]
    .filter((id) => validIds.has(id))
    .sort((a, b) => a.localeCompare(b))
    .join(',');
}

/**
 * Parse `?layers=`. Returns `null` when the param is absent (use saved toggles).
 * An empty string means every known row is off.
 */
export function decodeMapLayersParam(
  raw: string | null,
  validIds: ReadonlySet<string>,
): Set<string> | null {
  if (raw === null) return null;
  const next = new Set<string>();
  for (const part of raw.split(',')) {
    const id = part.trim();
    if (!id || !validIds.has(id)) continue;
    next.add(id);
  }
  return next;
}

export function legendValidIdsForMap(
  mapId: MapTypeId,
  dynamicIds: Iterable<string> = [],
): Set<string> {
  const valid = new Set(mapLayerRegistryLegendRowIds(mapId));
  for (const id of dynamicIds) valid.add(id);
  return valid;
}

export function readMapLayersOverride(
  params: URLSearchParams,
  validIds: ReadonlySet<string>,
): Set<string> | null {
  if (!params.has(MAP_LAYERS_QUERY_PARAM)) return null;
  return decodeMapLayersParam(params.get(MAP_LAYERS_QUERY_PARAM), validIds);
}

/** Merge `layers` into the current URL without navigation (view and other params stay). */
export function replaceMapLayersInLocation(
  enabledIds: Iterable<string>,
  validIds: ReadonlySet<string>,
): void {
  if (typeof window === 'undefined') return;
  const url = new URL(window.location.href);
  const encoded = encodeMapLayersParam(enabledIds, validIds);
  if (encoded) url.searchParams.set(MAP_LAYERS_QUERY_PARAM, encoded);
  else url.searchParams.set(MAP_LAYERS_QUERY_PARAM, '');
  const query = url.searchParams.toString();
  window.history?.replaceState?.(window.history.state, '', `${url.pathname}${query ? `?${query}` : ''}`);
}