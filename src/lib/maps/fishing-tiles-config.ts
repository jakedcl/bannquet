/** When set, the fishing map reads official GIS from vector tiles instead of live viewport GeoJSON. */

export function fishingPmtilesEnabled(): boolean {
  return fishingPmtilesBaseUrl() != null;
}

/** Public base URL for fishing.pmtiles and fishing-counts.json (same directory). */
export function fishingPmtilesBaseUrl(): string | null {
  const raw =
    process.env.NEXT_PUBLIC_FISHING_PMTILES_URL?.trim()
    || process.env.NEXT_PUBLIC_FISHING_TILES_BASE_URL?.trim()
    || '';
  if (!raw) return null;
  return raw.replace(/\/$/, '');
}

export function fishingCountsUrl(base: string): string {
  return `${base}/fishing-counts.json`;
}

export function fishingPmtilesUrl(base: string): string {
  return `${base}/fishing.pmtiles`;
}