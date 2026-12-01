import type { SaltwaterRow } from '@/lib/fishing/saltwater-rows';

/** Fields the saltwater client table and search need — omit lat/lon and duplicate haystack inputs. */
export type SaltwaterWireRow = Pick<
  SaltwaterRow,
  | 'id'
  | 'name'
  | 'stateLabel'
  | 'kind'
  | 'lat'
  | 'lon'
  | 'status'
  | 'county'
  | 'town'
  | 'tide'
  | 'sourceName'
  | 'sourceHref'
  | 'href'
  | 'external'
  | 'linkOnly'
  | 'conditionsHref'
>;

export function saltwaterSearchHaystack(
  row: Pick<SaltwaterRow, 'name' | 'stateLabel' | 'kind' | 'town' | 'county' | 'status' | 'tide'>,
): string {
  return [row.name, row.stateLabel, row.kind, row.town, row.county, row.status, row.tide?.label]
    .filter((part) => part && part.trim())
    .join(' ')
    .toLowerCase();
}

export function slimSaltwaterRow(row: SaltwaterRow): SaltwaterWireRow {
  return {
    id: row.id,
    name: row.name,
    stateLabel: row.stateLabel,
    kind: row.kind,
    lat: row.lat,
    lon: row.lon,
    status: row.status,
    county: row.county,
    town: row.town,
    tide: row.tide,
    sourceName: row.sourceName,
    sourceHref: row.sourceHref,
    href: row.href,
    external: row.external,
    linkOnly: row.linkOnly,
    conditionsHref: row.conditionsHref,
  };
}

export function wireRowToSaltwaterRow(row: SaltwaterWireRow): SaltwaterRow {
  return {
    ...row,
    search: saltwaterSearchHaystack(row),
  };
}

export function hydrateSaltwaterWireRows(rows: SaltwaterRow[] | SaltwaterWireRow[]): SaltwaterRow[] {
  return rows as SaltwaterRow[];
}