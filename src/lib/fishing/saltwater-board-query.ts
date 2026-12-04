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
  | 'sensor'
  | 'sourceName'
  | 'sourceHref'
  | 'href'
  | 'external'
  | 'linkOnly'
>;

export function saltwaterSearchHaystack(
  row: Pick<SaltwaterRow, 'name' | 'stateLabel' | 'kind' | 'town' | 'county' | 'status' | 'tide' | 'sensor'>,
): string {
  return [row.name, row.stateLabel, row.kind, row.town, row.county, row.status, row.tide?.label, row.sensor?.label]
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
    sensor: row.sensor,
    sourceName: row.sourceName,
    sourceHref: row.sourceHref,
    href: row.href,
    external: row.external,
    linkOnly: row.linkOnly,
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