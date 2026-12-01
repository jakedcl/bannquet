/** Pure helpers for median snapshots (safe to import from tests and client-free code). */
export function pickSiteMedians(stored: Record<string, number>, sites: string[]): Record<string, number> {
  const out: Record<string, number> = {};
  for (const site of sites) {
    const value = stored[site];
    if (value != null && Number.isFinite(value)) out[site] = value;
  }
  return out;
}