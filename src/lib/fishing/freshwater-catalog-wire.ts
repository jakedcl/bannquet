import { countyMatchKey } from '@/lib/fishing/water-places';
import type { FreshwaterRow, FreshwaterTableKind } from '@/lib/fishing/freshwater-rows';
import {
  FRESHWATER_STATES,
  STOCKING_LINKS,
  freshwaterStateLabel,
  type FreshwaterState,
  type FreshwaterStateFilter,
  type FreshwaterTab,
} from '@/lib/fishing/freshwater-states';
import { freshwaterSearchHaystack } from '@/lib/fishing/freshwater-board-query';
import { parseGaugeNumber, type GaugeView } from '@/lib/fishing/readings';

/** Static board fields stored on `catalog_entries.meta.wire`. Live USGS flow is overlaid at read time. */
export type FreshwaterCatalogWire = Omit<
  FreshwaterRow,
  'flow' | 'flowSort' | 'flowState' | 'temp' | 'tempState' | 'verdict' | 'search'
> & {
  search?: string;
  stockingYear?: string | null;
};

const RIVER_TAB_KINDS = new Set<FreshwaterTableKind>([
  'River',
  'Trout stream',
  'Special regulations',
  'Wild trout',
  'Restricted stream',
  'Streambank fishing',
]);

const LAKE_TAB_KINDS = new Set<FreshwaterTableKind>([
  'Lake',
  'Fishing access',
  'Boat launch',
  'Fishing pier',
  'Special regulations (lake)',
  'Restricted lake',
  'Family-friendly fishing',
  'Wild trout',
]);

const STOCKING_TAB_KINDS = new Set<FreshwaterTableKind>([
  'Stocking',
  'Stocked water',
  'Planned stocking',
]);

export function freshwaterRowToCatalogWire(row: FreshwaterRow): FreshwaterCatalogWire {
  return {
    id: row.id,
    name: row.name,
    stateLabel: row.stateLabel,
    stateCode: row.stateCode,
    kind: row.kind,
    status: row.status,
    href: row.href,
    external: row.external,
    usgsHref: row.usgsHref,
    county: row.county,
    town: row.town,
    species: row.species,
    acres: row.acres,
    note: row.note,
    launch: row.launch,
    when: row.when,
    number: row.number,
    numberSort: row.numberSort,
    lat: row.lat,
    lon: row.lon,
    stockingInfo: row.stockingInfo,
    regsText: row.regsText,
    description: row.description,
    accessType: row.accessType,
    photoHref: row.photoHref,
    sourceName: row.sourceName,
    sourceHref: row.sourceHref,
    linkOnly: row.linkOnly,
    search: row.search,
    site: row.site ?? siteFromFreshwaterIdentity(row.id, row.href),
  };
}

export function siteFromFreshwaterIdentity(id: string, href: string | null | undefined): string | null {
  if (id.startsWith('river-')) return id.slice('river-'.length) || null;
  const match = href?.match(/^\/fishing\/([^/?#]+)$/);
  return match?.[1] ?? null;
}

export function overlayLiveFreshwaterGauges(rows: FreshwaterRow[], gauges: GaugeView[]): FreshwaterRow[] {
  const bySite = new Map(gauges.map((gauge) => [gauge.site, gauge]));
  return rows.map((row) => {
    const site = row.site ?? siteFromFreshwaterIdentity(row.id, row.href);
    if (!site) return row;
    const gauge = bySite.get(site);
    if (!gauge) return { ...row, site };
    const flow = gauge.flowState === 'value' ? gauge.flow : null;
    const temp = gauge.tempState === 'value' ? gauge.temp : null;
    const verdict = gauge.verdict?.trim() ? gauge.verdict : null;
    return {
      ...row,
      site,
      flow,
      flowSort: flow ? parseGaugeNumber(flow.split(' ')[0] ?? '') : null,
      flowState: gauge.flowState ?? null,
      temp,
      tempState: gauge.tempState ?? null,
      verdict,
      status: verdict ?? row.status,
    };
  });
}

/**
 * Maine stocking rows have no coordinates of their own; the stored copy was pinned by name, and pond names repeat
 * across the state. Keep such a pin only when the water it was taken from names the same county.
 */
export function dropUnconfirmedMaineStockingPins(rows: FreshwaterRow[]): FreshwaterRow[] {
  const key = (row: FreshwaterRow, county: string | null) => `${row.lat?.toFixed(4)},${row.lon?.toFixed(4)},${county}`;
  const isStocking = (row: FreshwaterRow) => row.id.startsWith('me-stock-');
  const known = new Set(
    rows
      .filter((row) => row.stateCode === 'me' && !isStocking(row) && row.lat != null && countyMatchKey(row.county))
      .map((row) => key(row, countyMatchKey(row.county))),
  );
  return rows.map((row) =>
    isStocking(row) && row.lat != null && row.county && !known.has(key(row, countyMatchKey(row.county)))
      ? { ...row, lat: null, lon: null }
      : row,
  );
}

/** Map identity pins today are USGS rivers, NY lakes, and NY/ME stocking rows. GIS shapes stay on tiles. */
export function isFreshwaterMapIdentityRow(row: Pick<FreshwaterRow, 'id' | 'kind' | 'site'>): boolean {
  if (row.kind === 'River' && (row.site || row.id.startsWith('river-'))) return true;
  if (row.id.startsWith('lake-')) return true;
  if (row.id.startsWith('ny-stock-') || row.id.startsWith('me-stock-')) return true;
  return false;
}

export function catalogWireFromFreshwaterMeta(meta: unknown): FreshwaterCatalogWire | null {
  if (!meta || typeof meta !== 'object') return null;
  const wire = (meta as { wire?: FreshwaterCatalogWire }).wire;
  if (!wire || typeof wire.id !== 'string' || !wire.id.trim()) return null;
  if (typeof wire.name !== 'string' || !wire.name.trim()) return null;
  if (typeof wire.kind !== 'string' || !wire.kind.trim()) return null;
  return wire;
}

export function freshwaterRowFromCatalogWire(wire: FreshwaterCatalogWire): FreshwaterRow {
  const search = wire.search?.trim()
    ? wire.search
    : freshwaterSearchHaystack({
        name: wire.name,
        county: wire.county,
        town: wire.town,
        status: wire.status,
        stockingInfo: wire.stockingInfo,
        regsText: wire.regsText,
        kind: wire.kind,
        stateLabel: wire.stateLabel,
        species: wire.species,
      });
  return {
    id: wire.id,
    name: wire.name,
    stateLabel: wire.stateLabel,
    stateCode: wire.stateCode ?? null,
    kind: wire.kind,
    status: wire.status ?? null,
    href: wire.href ?? null,
    external: Boolean(wire.external),
    usgsHref: wire.usgsHref ?? null,
    search,
    site: wire.site ?? null,
    flow: null,
    flowSort: null,
    flowState: null,
    temp: null,
    tempState: null,
    verdict: null,
    county: wire.county ?? null,
    town: wire.town ?? null,
    species: wire.species ?? null,
    acres: wire.acres ?? null,
    note: wire.note ?? null,
    launch: wire.launch ?? null,
    when: wire.when ?? null,
    number: wire.number ?? null,
    numberSort: wire.numberSort ?? null,
    lat: wire.lat ?? null,
    lon: wire.lon ?? null,
    stockingInfo: wire.stockingInfo ?? null,
    regsText: wire.regsText ?? null,
    description: wire.description ?? null,
    accessType: wire.accessType ?? null,
    photoHref: wire.photoHref ?? null,
    sourceName: wire.sourceName ?? null,
    sourceHref: wire.sourceHref ?? null,
    linkOnly: Boolean(wire.linkOnly),
  };
}

export function freshwaterTabIncludesKind(tab: FreshwaterTab, kind: FreshwaterTableKind): boolean {
  if (tab === 'all') return kind !== 'Link';
  if (tab === 'rivers') return RIVER_TAB_KINDS.has(kind);
  if (tab === 'lakes') return LAKE_TAB_KINDS.has(kind);
  if (tab === 'stocking') return STOCKING_TAB_KINDS.has(kind);
  return false;
}

export function freshwaterStateMatches(
  filter: FreshwaterState | 'all',
  stateCode: FreshwaterState | null,
): boolean {
  if (filter === 'all') return true;
  return stateCode === filter;
}

/** Vermont has no copied stocking table, so the stocking tab keeps the official schedule link. */
export function freshwaterBoardLinkRows(
  state: FreshwaterStateFilter,
  tab: FreshwaterTab,
  rows: FreshwaterRow[],
): FreshwaterRow[] {
  if (tab !== 'all' && tab !== 'stocking') return [];
  const codes = state === 'all' ? FRESHWATER_STATES.map((item) => item.code) : [state];
  const out: FreshwaterRow[] = [];
  for (const code of codes) {
    if (code !== 'vt') continue;
    const hasVtStocking = rows.some(
      (row) => row.stateCode === 'vt' && STOCKING_TAB_KINDS.has(row.kind) && row.kind !== 'Link',
    );
    const hasVtGis = rows.some((row) => row.stateCode === 'vt' && row.kind !== 'Link');
    if (hasVtStocking || (hasVtGis && tab === 'all')) continue;
    for (const [index, link] of (STOCKING_LINKS.vt ?? []).entries()) {
      out.push({
        id: `link-stocking-vt-${index}`,
        name: link.label,
        stateLabel: freshwaterStateLabel('vt'),
        stateCode: 'vt',
        kind: 'Stocking',
        status: 'Link only',
        href: link.href,
        external: true,
        usgsHref: null,
        search: `${link.label} ${link.note} stocking vt link`.toLowerCase(),
        site: null,
        flow: null,
        flowSort: null,
        flowState: null,
        temp: null,
        tempState: null,
        verdict: null,
        county: null,
        town: null,
        species: null,
        acres: null,
        note: link.note,
        launch: null,
        when: null,
        number: null,
        numberSort: null,
        lat: null,
        lon: null,
        stockingInfo: null,
        regsText: null,
        description: link.note,
        accessType: null,
        photoHref: null,
        sourceName: link.label,
        sourceHref: link.href,
        linkOnly: true,
      });
    }
  }
  return out;
}

/**
 * Board tabs follow `assembleFreshwaterRows`: NY lakes are the Open Data lake
 * list, NY DEC launches stay on the all tab, and Maine dashboard trout stay off
 * the rivers tab.
 */
export function freshwaterBoardIncludesRow(
  state: FreshwaterState | 'all',
  tab: FreshwaterTab,
  row: Pick<FreshwaterRow, 'id' | 'kind' | 'stateCode'>,
): boolean {
  if (!freshwaterStateMatches(state, row.stateCode)) return false;
  if (row.kind === 'Link') return tab === 'all' || tab === 'lakes' || tab === 'stocking';
  if (tab === 'all') return true;
  if (tab === 'lakes' && row.stateCode === 'ny') return row.kind === 'Lake' || row.id.startsWith('lake-');
  if (tab === 'lakes' && row.stateCode === 'nh') return row.kind === 'Lake' || row.id.startsWith('nh-lake-');
  if (tab === 'rivers' && row.stateCode === 'me') return row.kind === 'River' || row.id.startsWith('river-');
  if (tab === 'stocking' && row.stateCode === 'me') {
    return row.kind === 'Stocking' || row.id.startsWith('me-stock-');
  }
  return freshwaterTabIncludesKind(tab, row.kind);
}
