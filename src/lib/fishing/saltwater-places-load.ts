import { unstable_cache } from 'next/cache';
import {
  assembleSaltwaterRows,
  readSaltwaterState,
  type SaltwaterRow,
  type SaltwaterStateFilter,
} from '@/lib/fishing/saltwater-rows';
import { loadSaltwaterGisFeatures } from '@/lib/fishing/saltwater-waters-gis';
import { tideStationCatalog } from '@/lib/fishing/tide-station-catalog.server';
import {
  hydrateSaltwaterWireRows,
  slimSaltwaterRow,
  type SaltwaterWireRow,
} from '@/lib/fishing/saltwater-board-query';
import { gisConsumptionRows } from '@/lib/fishing/saltwater-jurisdiction';
import { loadSaltwaterSpotFromCatalog } from '@/lib/catalog/load-saltwater-spot';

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
  const { rows } = assembleSaltwaterRows(state, gis.features, await tideStationCatalog());
  return {
    state,
    rows: rows.map(slimSaltwaterRow),
    problems: gis.problems,
  };
}

const loadCachedPlaces = unstable_cache(
  async (state: SaltwaterStateFilter) => buildPlacesPayload(state),
  ['saltwater-places-wire-v6'],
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

export { saltwaterSpotIdStateFilter } from '@/lib/fishing/saltwater-spot-id';
export { gisSpotUsesSaltwaterClassificationGate } from '@/lib/fishing/saltwater-spot-gate';

export async function loadSaltwaterPlacesPayload(
  stateRaw: string | null,
): Promise<SaltwaterPlacesPayload> {
  const state = readSaltwaterState(stateRaw ?? undefined);
  if (state === 'all') {
    return buildAllPlacesPayload();
  }
  return loadCachedPlaces(state);
}

/**
 * One spot for RSC pages. Reads `catalog_entries.meta.wire` and the stored
 * `salinityClass` flag. Does not rebuild the live GIS classification list.
 */
export async function loadSaltwaterPlaceById(id: string): Promise<SaltwaterWireRow | null> {
  return loadSaltwaterSpotFromCatalog(id.trim());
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