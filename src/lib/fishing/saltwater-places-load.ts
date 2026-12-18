import { unstable_cache } from 'next/cache';
import {
  assembleSaltwaterRows,
  readSaltwaterState,
  type SaltwaterRow,
  type SaltwaterStateFilter,
} from '@/lib/fishing/saltwater-rows';
import { loadSaltwaterGisFeatures } from '@/lib/fishing/saltwater-waters-gis';
import {
  hydrateSaltwaterWireRows,
  slimSaltwaterRow,
  type SaltwaterWireRow,
} from '@/lib/fishing/saltwater-board-query';
import { gisConsumptionRows } from '@/lib/fishing/saltwater-jurisdiction';

const PLACES_CACHE_SECONDS = 3600;

/** Per-state cached payloads stay under Next.js's 2 MB data-cache entry limit. */
const SALTWATER_STATE_SLICES: SaltwaterStateFilter[] = ['nj', 'ct', 'ri', 'ma', 'me', 'ny'];

export type SaltwaterPlacesPayload = {
  state: SaltwaterStateFilter;
  rows: SaltwaterRow[] | SaltwaterWireRow[];
  problems: string[];
};

async function buildPlacesPayload(state: SaltwaterStateFilter): Promise<SaltwaterPlacesPayload> {
  const gis = await loadSaltwaterGisFeatures();
  const { rows } = assembleSaltwaterRows(state, gis.features);
  return {
    state,
    rows: rows.map(slimSaltwaterRow),
    problems: gis.problems,
  };
}

const loadCachedPlaces = unstable_cache(
  async (state: SaltwaterStateFilter) => buildPlacesPayload(state),
  ['saltwater-places-wire-v2'],
  { revalidate: PLACES_CACHE_SECONDS, tags: ['saltwater-places'] },
);

async function buildAllPlacesPayload(): Promise<SaltwaterPlacesPayload> {
  const slices = await Promise.all(SALTWATER_STATE_SLICES.map((state) => loadCachedPlaces(state)));
  const seen = new Set<string>();
  const rows: SaltwaterWireRow[] = [];
  const problems: string[] = [];
  for (const slice of slices) {
    for (const problem of slice.problems) {
      if (!problems.includes(problem)) problems.push(problem);
    }
    for (const row of slice.rows) {
      if (seen.has(row.id)) continue;
      seen.add(row.id);
      rows.push(row);
    }
  }
  rows.sort((a, b) => a.name.localeCompare(b.name, 'en', { sensitivity: 'base' }));
  return { state: 'all', rows, problems };
}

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
  return SALTWATER_STATE_SLICES.includes(code) ? code : null;
}

export async function loadSaltwaterPlacesPayload(
  stateRaw: string | null,
): Promise<SaltwaterPlacesPayload> {
  const state = readSaltwaterState(stateRaw ?? undefined);
  if (state === 'all') {
    return buildAllPlacesPayload();
  }
  return loadCachedPlaces(state);
}

/** One spot for RSC pages — one state slice (always under the 2 MB cache cap), not the full all merge. */
export async function loadSaltwaterPlaceById(id: string): Promise<SaltwaterWireRow | null> {
  const state = saltwaterSpotIdStateFilter(id);
  if (state) {
    const payload = await loadCachedPlaces(state);
    return payload.rows.find((row) => row.id === id) ?? null;
  }
  const all = await buildAllPlacesPayload();
  return all.rows.find((row) => row.id === id) ?? null;
}

export function findSaltwaterRow(rows: SaltwaterRow[], id: string): SaltwaterRow | null {
  return rows.find((row) => row.id === id) ?? null;
}

/** Eat-safe rows for the saltwater page hero — cached with the same GIS fan-out, no full wire download on RSC. */
export async function loadSaltwaterConsumptionAdvisories(
  stateRaw: string | null,
): Promise<{ rows: SaltwaterRow[]; problems: string[] }> {
  const payload = await loadSaltwaterPlacesPayload(stateRaw);
  const rows = hydrateSaltwaterWireRows(payload.rows);
  return {
    rows: gisConsumptionRows(rows),
    problems: payload.problems,
  };
}