/** When set with a PMTiles URL, the backcountry map reads vector tiles instead of live viewport GeoJSON. */

export function backcountryPmtilesEnabled(): boolean {
  return backcountryPmtilesBaseUrl() != null;
}

/** Public base URL for backcountry.pmtiles and backcountry-counts.json (same directory). */
export function backcountryPmtilesBaseUrl(): string | null {
  const raw =
    process.env.NEXT_PUBLIC_BACKCOUNTRY_PMTILES_URL?.trim()
    || process.env.NEXT_PUBLIC_BACKCOUNTRY_TILES_BASE_URL?.trim()
    || '';
  if (!raw) return null;
  return raw.replace(/\/$/, '');
}

export function backcountryCountsUrl(base: string): string {
  return `${base}/backcountry-counts.json`;
}

export function backcountryPmtilesUrl(base: string): string {
  return `${base}/backcountry.pmtiles`;
}