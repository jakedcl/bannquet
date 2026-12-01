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
  ['saltwater-places-wire-v1'],
  { revalidate: PLACES_CACHE_SECONDS, tags: ['saltwater-places'] },
);

export async function loadSaltwaterPlacesPayload(
  stateRaw: string | null,
): Promise<SaltwaterPlacesPayload> {
  const state = readSaltwaterState(stateRaw ?? undefined);
  return loadCachedPlaces(state);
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