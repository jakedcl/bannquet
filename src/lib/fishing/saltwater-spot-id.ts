import type { SaltwaterStateFilter } from '@/lib/fishing/saltwater-rows';

const SLICES: SaltwaterStateFilter[] = ['nj', 'ct', 'ri', 'ma', 'me', 'ny'];

/**
 * Map a GIS spot id (`njf-…`, `maf-…`, `shore-…`) to the state filter used for cached slices.
 * Returns null when the prefix is unknown (caller should scan all slices).
 */
export function saltwaterSpotIdStateFilter(id: string): SaltwaterStateFilter | null {
  const key = id.trim();
  if (!key) return null;
  if (key.startsWith('shore-')) return 'ny';
  const match = /^([a-z]{2})f-/.exec(key);
  if (!match) return null;
  const code = match[1] as SaltwaterStateFilter;
  return SLICES.includes(code) ? code : null;
}