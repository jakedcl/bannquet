import { easternDate } from '@/lib/fishing/clock';
import { easternMonthDay, loadDailyMedians } from '@/lib/fishing/daily-stats';
import { withVerdicts } from '@/lib/fishing/flow-verdict';
import { rowsAfterPagination, rowsForBoardCache } from '@/lib/fishing/freshwater-board-cache';
import {
  filterBoardRows,
  paginateRows,
  readFreshwaterBoardQuery,
  wireRowToFreshwaterRow,
  type FreshwaterBoardQuery,
  type FreshwaterSummaryWireRow,
} from '@/lib/fishing/freshwater-board-query';
import {
  freshwaterBoardIncludesRow,
  freshwaterBoardLinkRows,
  overlayLiveFreshwaterGauges,
} from '@/lib/fishing/freshwater-catalog-wire';
import { freshwaterLayout, type FreshwaterLayout, type FreshwaterRow } from '@/lib/fishing/freshwater-rows';
import {
  FRESHWATER_STATES,
  LAKE_LINKS,
  STOCKING_LINKS,
  type FreshwaterStateFilter,
  type FreshwaterTab,
  type OutboundLink,
} from '@/lib/fishing/freshwater-states';
import type { GaugeView } from '@/lib/fishing/readings';
import { TROUT_CHECKED, TROUT_SOURCE, troutStreamStatus } from '@/lib/fishing/trout';
import { loadMountainGauges } from '@/lib/fishing/usgs';
import { loadFreshwaterSpotRowsFromCatalog } from '@/lib/catalog/load-freshwater-spots.server';
import { catalogWireFromFreshwaterMeta } from '@/lib/fishing/freshwater-catalog-wire';
import { getDb } from '@/db';
import { catalogEntries } from '@/db/schema';
import { like } from 'drizzle-orm';

export type FreshwaterBoardPayload = {
  layout: FreshwaterLayout;
  rows: FreshwaterRow[] | FreshwaterSummaryWireRow[];
  total: number;
  offset: number;
  limit: number;
  kinds: string[];
  sourceLinks: OutboundLink[];
  emptyLinks: OutboundLink[];
  trout: { title: string; detail: string; checked: string; source: string } | null;
  stockingNote: string | null;
  stockingTruncated: boolean;
  problems: string[];
  parkingError: string | null;
  parkingTruncated: boolean;
};

type FreshwaterBoardSlice = Omit<FreshwaterBoardPayload, 'total' | 'offset' | 'limit' | 'kinds'>;

export async function loadFreshwaterBoard(
  state: FreshwaterStateFilter,
  tab: FreshwaterTab,
  now: number,
  query: FreshwaterBoardQuery,
): Promise<FreshwaterBoardPayload> {
  const base = await buildCatalogBoardSlice(state, tab, now);
  const filtered = filterBoardRows(base.rows, query.q, query.kind);
  const kinds = [...new Set(base.rows.map((row) => row.kind))].sort((a, b) => a.localeCompare(b));
  const page = paginateRows(filtered, query.offset, query.limit);
  const rows = rowsAfterPagination(base.layout, page);

  return {
    layout: base.layout,
    rows,
    total: filtered.length,
    offset: query.offset,
    limit: query.limit,
    kinds,
    sourceLinks: base.sourceLinks,
    emptyLinks: base.emptyLinks,
    trout: base.trout,
    stockingNote: base.stockingNote,
    stockingTruncated: base.stockingTruncated,
    problems: base.problems,
    parkingError: base.parkingError,
    parkingTruncated: base.parkingTruncated,
  };
}

export function hydrateWireRows(rows: FreshwaterRow[] | FreshwaterSummaryWireRow[]): FreshwaterRow[] {
  if (rows.length === 0) return [];
  if ('flow' in rows[0]!) return rows as FreshwaterRow[];
  return (rows as FreshwaterSummaryWireRow[]).map(wireRowToFreshwaterRow);
}

async function buildCatalogBoardSlice(
  state: FreshwaterStateFilter,
  tab: FreshwaterTab,
  now: number,
): Promise<FreshwaterBoardSlice> {
  const catalogRows = await loadFreshwaterSpotRowsFromCatalog();
  const problems: string[] = [];
  const wantRivers = tab === 'all' || tab === 'rivers';
  let gauges: GaugeView[] = [];
  if (wantRivers) {
    try {
      const rawGauges = await loadMountainGauges();
      let medians: Record<string, number> = {};
      if (rawGauges.length > 0) {
        try {
          const { month, day } = easternMonthDay(now);
          const sites = rawGauges
            .filter((gauge) => state === 'all' || gauge.state)
            .map((gauge) => gauge.site);
          if (sites.length > 0) medians = await loadDailyMedians(sites, month, day);
        } catch (error) {
          console.error('USGS daily medians did not load', error);
        }
      }
      gauges = withVerdicts(rawGauges, medians);
    } catch (error) {
      console.error('River readings are unavailable.', error);
      problems.push('River readings are unavailable.');
    }
  }

  const listingRows = overlayLiveFreshwaterGauges(
    [
      ...catalogRows.filter((row) => freshwaterBoardIncludesRow(state, tab, row)),
      ...freshwaterBoardLinkRows(state, tab, catalogRows),
    ],
    gauges,
  );

  const layout = freshwaterLayout(state, tab);
  const showTrout = (state === 'all' || state === 'ny') && (tab === 'all' || tab === 'rivers');
  const troutStatus = troutStreamStatus(easternDate(now));
  const stockingYear = await readCatalogStockingYear();
  const year = Number(easternDate(now).slice(0, 4));
  const hasNyStocking = listingRows.some((row) => row.id.startsWith('ny-stock-'))
    || catalogRows.some((row) => row.id.startsWith('ny-stock-'));

  return {
    layout,
    rows: rowsForBoardCache(layout, listingRows),
    sourceLinks: stockingSourceLinks(state, tab, catalogRows),
    emptyLinks: listingRows.length === 0 ? stateLinks(state) : [],
    trout: showTrout
      ? { title: troutStatus.title, detail: troutStatus.detail, checked: TROUT_CHECKED, source: TROUT_SOURCE }
      : null,
    stockingNote: hasNyStocking && stockingYear
      ? `Actual stockings for ${stockingYear}. The file has a month, not a day.${Number(stockingYear) < year ? ' The newer season is not in this file yet.' : ''}`
      : hasNyStocking
        ? 'Actual stockings. The file has a month, not a day.'
        : null,
    stockingTruncated: false,
    problems,
    parkingError: null,
    parkingTruncated: false,
  };
}

function stockingSourceLinks(
  state: FreshwaterStateFilter,
  tab: FreshwaterTab,
  rows: FreshwaterRow[],
): OutboundLink[] {
  const links: OutboundLink[] = [];
  const states = state === 'all' ? FRESHWATER_STATES.map((item) => item.code) : [state];
  for (const code of states) {
    const hasStocking = rows.some(
      (row) => row.stateCode === code && (row.kind === 'Stocking' || row.kind === 'Stocked water' || row.kind === 'Planned stocking'),
    );
    if (!hasStocking) continue;
    if (code === 'ny' && (tab === 'all' || tab === 'stocking') && (state === 'all' || state === 'ny')) {
      links.push(...(STOCKING_LINKS.ny ?? []));
    } else if (code === 'me' && (tab === 'all' || tab === 'stocking') && (state === 'all' || state === 'me')) {
      links.push(...(STOCKING_LINKS.me ?? []));
    } else if (code === 'nj' && tab === 'stocking') {
      links.push(...(STOCKING_LINKS.nj ?? []));
    } else if (code === 'nh' && (tab === 'all' || tab === 'stocking')) {
      links.push(...(STOCKING_LINKS.nh ?? []));
    } else if (code === 'ri' && (tab === 'all' || tab === 'stocking')) {
      links.push(...(STOCKING_LINKS.ri ?? []));
    }
  }
  return links;
}

function stateLinks(state: FreshwaterStateFilter): OutboundLink[] {
  if (state === 'all') return [];
  const seen = new Set<string>();
  const links = [...(LAKE_LINKS[state] ?? []), ...(STOCKING_LINKS[state] ?? [])];
  return links.filter((link) => {
    if (seen.has(link.href)) return false;
    seen.add(link.href);
    return true;
  });
}

async function readCatalogStockingYear(): Promise<string | null> {
  const rows = await getDb()
    .select({ meta: catalogEntries.meta })
    .from(catalogEntries)
    .where(like(catalogEntries.id, 'freshwater:ny-stock-%'))
    .limit(8);
  for (const row of rows) {
    const wire = catalogWireFromFreshwaterMeta(row.meta);
    if (wire?.stockingYear) return wire.stockingYear;
  }
  return null;
}

/** All freshwater board rows from catalog wire. Live USGS flow is overlaid when gauges load. */
export async function loadFreshwaterCatalogRows(): Promise<FreshwaterRow[]> {
  const rows = await loadFreshwaterSpotRowsFromCatalog();
  try {
    const rawGauges = await loadMountainGauges();
    return overlayLiveFreshwaterGauges(rows, rawGauges);
  } catch (error) {
    console.error('River readings are unavailable.', error);
    return rows;
  }
}

export { readFreshwaterBoardQuery };
