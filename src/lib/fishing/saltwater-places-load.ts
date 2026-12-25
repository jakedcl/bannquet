import {
  readSaltwaterState,
  type SaltwaterRow,
  type SaltwaterStateFilter,
} from '@/lib/fishing/saltwater-rows';
import {
  hydrateSaltwaterWireRows,
  type SaltwaterWireRow,
} from '@/lib/fishing/saltwater-board-query';
import { gisConsumptionRows } from '@/lib/fishing/saltwater-jurisdiction';
import { loadSaltwaterSpotFromCatalog } from '@/lib/catalog/load-saltwater-spot';
import { loadSaltwaterBoardRowsFromCatalog } from '@/lib/catalog/load-saltwater-spots.server';

export type SaltwaterPlacesPayload = {
  state: SaltwaterStateFilter;
  rows: SaltwaterRow[] | SaltwaterWireRow[];
  problems: string[];
};

function stateMatches(filter: SaltwaterStateFilter, label: string): boolean {
  if (filter === 'all') return true;
  return label.toLowerCase() === filter;
}

export { saltwaterSpotIdStateFilter } from '@/lib/fishing/saltwater-spot-id';
export { gisSpotUsesSaltwaterClassificationGate } from '@/lib/fishing/saltwater-spot-gate';

export async function loadSaltwaterPlacesPayload(
  stateRaw: string | null,
): Promise<SaltwaterPlacesPayload> {
  const state = readSaltwaterState(stateRaw ?? undefined);
  const rows = (await loadSaltwaterBoardRowsFromCatalog()).filter((row) => stateMatches(state, row.stateLabel));
  return { state, rows, problems: [] };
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

/** Eat-safe rows for the saltwater page hero — catalog board rows, no live GIS rebuild. */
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
