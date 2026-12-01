import type { FreshwaterLayout, FreshwaterRow } from '@/lib/fishing/freshwater-rows';

export const FRESHWATER_BOARD_DEFAULT_LIMIT = 400;
export const FRESHWATER_BOARD_MAX_LIMIT = 2000;

export type FreshwaterBoardQuery = {
  q: string;
  kind: string;
  offset: number;
  limit: number;
};

export function readFreshwaterBoardQuery(searchParams: URLSearchParams): FreshwaterBoardQuery {
  const q = (searchParams.get('q') ?? '').trim().toLowerCase();
  const kind = (searchParams.get('kind') ?? 'all').trim();
  const offsetRaw = Number(searchParams.get('offset') ?? '0');
  const limitRaw = Number(searchParams.get('limit') ?? String(FRESHWATER_BOARD_DEFAULT_LIMIT));
  const offset = Number.isFinite(offsetRaw) && offsetRaw > 0 ? Math.floor(offsetRaw) : 0;
  const limit = Number.isFinite(limitRaw)
    ? Math.min(FRESHWATER_BOARD_MAX_LIMIT, Math.max(1, Math.floor(limitRaw)))
    : FRESHWATER_BOARD_DEFAULT_LIMIT;
  return { q, kind, offset, limit };
}

/** Fields needed for the summary table and server search. */
export type FreshwaterSummaryWireRow = Pick<
  FreshwaterRow,
  | 'id'
  | 'name'
  | 'stateLabel'
  | 'kind'
  | 'county'
  | 'town'
  | 'status'
  | 'stockingInfo'
  | 'regsText'
  | 'sourceName'
  | 'sourceHref'
  | 'href'
  | 'external'
  | 'photoHref'
  | 'usgsHref'
  | 'lat'
  | 'lon'
>;

export function slimFreshwaterRow(row: FreshwaterRow): FreshwaterSummaryWireRow {
  return {
    id: row.id,
    name: row.name,
    stateLabel: row.stateLabel,
    kind: row.kind,
    county: row.county,
    town: row.town,
    status: row.status,
    stockingInfo: row.stockingInfo,
    regsText: row.regsText,
    sourceName: row.sourceName,
    sourceHref: row.sourceHref,
    href: row.href,
    external: row.external,
    photoHref: row.photoHref,
    usgsHref: row.usgsHref,
    lat: row.lat,
    lon: row.lon,
  };
}

export function isFullFreshwaterRow(
  row: FreshwaterRow | FreshwaterSummaryWireRow,
): row is FreshwaterRow {
  return 'flow' in row;
}

export function wireRowToFreshwaterRow(row: FreshwaterSummaryWireRow): FreshwaterRow {
  return {
    id: row.id,
    name: row.name,
    stateLabel: row.stateLabel,
    stateCode: null,
    kind: row.kind,
    status: row.status,
    href: row.href,
    external: row.external,
    usgsHref: row.usgsHref,
    search: freshwaterSearchHaystack(row),
    site: null,
    flow: null,
    flowSort: null,
    flowState: null,
    temp: null,
    tempState: null,
    verdict: null,
    county: row.county,
    town: row.town,
    species: null,
    acres: null,
    note: null,
    launch: null,
    when: null,
    number: null,
    numberSort: null,
    lat: row.lat,
    lon: row.lon,
    stockingInfo: row.stockingInfo,
    regsText: row.regsText,
    description: null,
    accessType: null,
    photoHref: row.photoHref,
    sourceName: row.sourceName,
    sourceHref: row.sourceHref,
    linkOnly: false,
  };
}

export function freshwaterSearchHaystack(
  row: Pick<
    FreshwaterRow,
    'name' | 'county' | 'town' | 'status' | 'stockingInfo' | 'regsText' | 'kind' | 'stateLabel'
  > & { species?: string | null },
): string {
  return [row.name, row.county, row.town, row.species, row.status, row.stockingInfo, row.regsText, row.kind, row.stateLabel]
    .filter((part) => part && part.trim())
    .join(' ')
    .toLowerCase();
}

export function filterBoardRows(
  rows: (FreshwaterRow | FreshwaterSummaryWireRow)[],
  q: string,
  kind: string,
): (FreshwaterRow | FreshwaterSummaryWireRow)[] {
  const needle = q.trim().toLowerCase();
  return rows.filter((row) => {
    if (kind !== 'all' && row.kind !== kind) return false;
    if (!needle) return true;
    return freshwaterSearchHaystack(row).includes(needle);
  });
}

export function filterFreshwaterRows(rows: FreshwaterRow[], q: string, kind: string): FreshwaterRow[] {
  const needle = q.trim().toLowerCase();
  return rows.filter((row) => {
    if (kind !== 'all' && row.kind !== kind) return false;
    if (!needle) return true;
    return freshwaterSearchHaystack(row).includes(needle);
  });
}

export function uniqueKinds(rows: FreshwaterRow[]): string[] {
  return [...new Set(rows.map((row) => row.kind))].sort((a, b) => a.localeCompare(b));
}

export function paginateRows<T>(rows: T[], offset: number, limit: number): T[] {
  return rows.slice(offset, offset + limit);
}

export function shouldSlimRows(layout: FreshwaterLayout): boolean {
  return layout === 'summary';
}