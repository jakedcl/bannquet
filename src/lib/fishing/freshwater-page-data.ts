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
import { assembleFreshwaterRows, freshwaterLayout, type FreshwaterLayout, type FreshwaterRow } from '@/lib/fishing/freshwater-rows';
import {
  freshwaterStateCode,
  type FreshwaterState,
  type FreshwaterStateFilter,
  type FreshwaterTab,
  type OutboundLink,
} from '@/lib/fishing/freshwater-states';
import { loadCtDashboardRows, type CtDashboardRow } from '@/lib/fishing/ct-waters-deep';
import { loadFishingLakes, type FishingLake } from '@/lib/fishing/lakes';
import type { MaineStockingRow } from '@/lib/fishing/maine-stocking';
import { loadMeDashboardRows } from '@/lib/fishing/me-waters-dashboard';
import { loadNhDashboardRows, type NhDashboardRow } from '@/lib/fishing/nh-waters';
import { loadNjDashboardRows } from '@/lib/fishing/nj-waters';
import { loadNyDecDashboardRows, type NyDecDashboardRow } from '@/lib/fishing/ny-waters-dec';
import { loadRiDashboardRows, type RiDashboardRow } from '@/lib/fishing/ri-waters-dem';
import { loadVtDashboardRows } from '@/lib/fishing/vt-waters';
import { loadPaPfbcDashboardRows, type PaPfbcDashboardRow } from '@/lib/fishing/pa-waters-pfbc';
import { loadParkingAreas, type ParkingArea } from '@/lib/fishing/pfr';
import { loadMaDashboardRows, type MaDashboardRow } from '@/lib/fishing/ma-waters';
import type { GaugeView } from '@/lib/fishing/readings';
import { loadActualStocking, loadMaineStocking, type ActualStocking } from '@/lib/fishing/stocking';
import { TROUT_CHECKED, TROUT_SOURCE, troutStreamStatus } from '@/lib/fishing/trout';
import { loadMountainGauges } from '@/lib/fishing/usgs';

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

type LoadedFreshwater = {
  gauges: GaugeView[];
  lakes: FishingLake[];
  nyStocking: ActualStocking[];
  meStocking: MaineStockingRow[];
  nyDec: NyDecDashboardRow[];
  njWaters: Awaited<ReturnType<typeof loadNjDashboardRows>>;
  meDashboard: Awaited<ReturnType<typeof loadMeDashboardRows>>;
  nhWaters: NhDashboardRow[];
  ctDeep: CtDashboardRow[];
  ma: MaDashboardRow[];
  paPfbc: PaPfbcDashboardRow[];
  riDem: RiDashboardRow[];
  parking: ParkingArea[];
  vt: Awaited<ReturnType<typeof loadVtDashboardRows>>;
  stockingYear: string | null;
  parkingError: string | null;
  parkingTruncated: boolean;
  stockingNote: string | null;
  stockingTruncated: boolean;
  problems: string[];
};

export async function loadFreshwaterBoard(
  state: FreshwaterStateFilter,
  tab: FreshwaterTab,
  now: number,
  query: FreshwaterBoardQuery,
): Promise<FreshwaterBoardPayload> {
  const base = state === 'all'
    ? await buildAllBoardSlice(tab)
    : await buildSlice(state, tab);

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

async function buildAllBoardSlice(tab: FreshwaterTab): Promise<FreshwaterBoardSlice> {
  const now = Date.now();
  const loaded = await loadFreshwater('all', tab, now);
  const listing = assembleFreshwaterRows('all', tab, {
    gauges: loaded.gauges,
    lakes: loaded.lakes,
    nyStocking: loaded.nyStocking,
    meStocking: loaded.meStocking,
    nyDec: loaded.nyDec,
    njWaters: loaded.njWaters,
    meDashboard: loaded.meDashboard,
    nhWaters: loaded.nhWaters,
    ctDeep: loaded.ctDeep,
    ma: loaded.ma,
    paPfbc: loaded.paPfbc,
    riDem: loaded.riDem,
    parking: loaded.parking,
    vt: loaded.vt,
    stockingYear: loaded.stockingYear,
  });
  const showTrout = tab === 'all' || tab === 'rivers';
  const troutStatus = troutStreamStatus(easternDate(now));

  const layout = freshwaterLayout('all', tab);
  return {
    layout,
    rows: rowsForBoardCache(layout, listing.rows),
    sourceLinks: listing.sourceLinks,
    emptyLinks: listing.emptyLinks,
    trout: showTrout
      ? { title: troutStatus.title, detail: troutStatus.detail, checked: TROUT_CHECKED, source: TROUT_SOURCE }
      : null,
    stockingNote: loaded.stockingNote,
    stockingTruncated: loaded.stockingTruncated,
    problems: loaded.problems,
    parkingError: loaded.parkingError,
    parkingTruncated: loaded.parkingTruncated,
  };
}

async function buildSlice(state: FreshwaterState, tab: FreshwaterTab): Promise<FreshwaterBoardSlice> {
  const now = Date.now();
  const loaded = await loadFreshwater(state, tab, now);
  const listing = assembleFreshwaterRows(state, tab, {
    gauges: loaded.gauges,
    lakes: loaded.lakes,
    nyStocking: loaded.nyStocking,
    meStocking: loaded.meStocking,
    nyDec: loaded.nyDec,
    njWaters: loaded.njWaters,
    meDashboard: loaded.meDashboard,
    nhWaters: loaded.nhWaters,
    ctDeep: loaded.ctDeep,
    ma: loaded.ma,
    paPfbc: loaded.paPfbc,
    riDem: loaded.riDem,
    parking: loaded.parking,
    vt: loaded.vt,
    stockingYear: loaded.stockingYear,
  });
  const showTrout = state === 'ny' && (tab === 'all' || tab === 'rivers');
  const troutStatus = troutStreamStatus(easternDate(now));

  const layout = freshwaterLayout(state, tab);
  return {
    layout,
    rows: rowsForBoardCache(layout, listing.rows),
    sourceLinks: listing.sourceLinks,
    emptyLinks: listing.emptyLinks,
    trout: showTrout
      ? { title: troutStatus.title, detail: troutStatus.detail, checked: TROUT_CHECKED, source: TROUT_SOURCE }
      : null,
    stockingNote: loaded.stockingNote,
    stockingTruncated: loaded.stockingTruncated,
    problems: loaded.problems,
    parkingError: loaded.parkingError,
    parkingTruncated: loaded.parkingTruncated,
  };
}

async function loadFreshwater(state: FreshwaterStateFilter, tab: FreshwaterTab, now: number): Promise<LoadedFreshwater> {
  const wantRivers = tab === 'all' || tab === 'rivers';
  const wantLakes = (tab === 'all' || tab === 'lakes') && (state === 'all' || state === 'ny');
  const wantNyStock = (tab === 'all' || tab === 'stocking') && (state === 'all' || state === 'ny');
  const wantMeStock = (tab === 'all' || tab === 'stocking') && (state === 'all' || state === 'me');
  const wantMeDashboard =
    (state === 'all' || state === 'me') && (tab === 'all' || tab === 'lakes' || tab === 'stocking');
  const wantNyDec = (state === 'all' || state === 'ny') && (tab === 'all' || tab === 'rivers');
  const wantNjWaters = state === 'all' || state === 'nj';
  const wantNhWaters =
    (state === 'all' || state === 'nh')
    && (tab === 'all' || tab === 'lakes' || tab === 'stocking');
  const wantCtDeep = (state === 'all' || state === 'ct') && (tab === 'all' || state === 'ct');
  const wantRiDem =
    (state === 'all' || state === 'ri')
    && (tab === 'all' || tab === 'rivers' || tab === 'lakes' || tab === 'stocking');
  const wantMaGis = state === 'all' || state === 'ma';
  const wantPaPfbc = state === 'all' || state === 'pa';
  const wantParking = (state === 'all' || state === 'ny') && tab === 'all';
  const wantVt = (state === 'all' || state === 'vt') && tab !== 'stocking';
  const problems: string[] = [];

  const [
    rawGauges,
    lakes,
    nyStock,
    nyDecLoad,
    njWatersLoad,
    riDemLoad,
    nhWatersLoad,
    ctDeepLoad,
    vtLoad,
    maLoad,
    paPfbcLoad,
    meDashboardLoad,
    maine,
    parking,
  ] = await Promise.all([
    (wantRivers || wantNyStock)
      ? readOrNull(loadMountainGauges(), wantRivers ? 'River readings are unavailable.' : null, problems)
      : Promise.resolve(null),
    (wantLakes || wantNyStock)
      ? readOrNull(
        loadFishingLakes(),
        wantLakes ? 'NY lakes are unavailable.' : 'Lake locations are unavailable, so some stocking pins are missing.',
        problems,
      )
      : Promise.resolve(null),
    wantNyStock ? readOrNull(loadActualStocking(), 'NY stocking is unavailable.', problems) : Promise.resolve(null),
    wantNyDec ? readOrNull(loadNyDecDashboardRows(), 'NY DEC fishing layers are unavailable.', problems) : Promise.resolve(null),
    wantNjWaters ? readOrNull(loadNjDashboardRows(), 'NJ freshwater layers are unavailable.', problems) : Promise.resolve(null),
    wantRiDem ? readOrNull(loadRiDashboardRows(), 'RI DEM fishing layers are unavailable.', problems) : Promise.resolve(null),
    wantNhWaters
      ? readOrNull(loadNhDashboardRows(), 'NH Fish & Game fishing layers are unavailable.', problems)
      : Promise.resolve(null),
    wantCtDeep ? readOrNull(loadCtDashboardRows(), 'Connecticut DEEP fishing layers are unavailable.', problems) : Promise.resolve(null),
    wantVt ? readOrNull(loadVtDashboardRows(), 'Vermont ANR fishing layers are unavailable.', problems) : Promise.resolve(null),
    wantMaGis ? readOrNull(loadMaDashboardRows(), 'Massachusetts fishing layers are unavailable.', problems) : Promise.resolve(null),
    wantPaPfbc ? readOrNull(loadPaPfbcDashboardRows(), 'Pennsylvania PFBC layers are unavailable.', problems) : Promise.resolve(null),
    wantMeDashboard
      ? readOrNull(loadMeDashboardRows(), 'Maine fishing GIS layers are unavailable.', problems)
      : Promise.resolve(null),
    wantMeStock ? readOrNull(loadMaineStocking(), 'Maine stocking is unavailable.', problems) : Promise.resolve(null),
    wantParking ? loadParkingAreas().catch((error) => {
      console.error('Angler parking did not load', error);
      problems.push('Angler parking is unavailable.');
      return null;
    }) : Promise.resolve(null),
  ]);

  let medians: Record<string, number> = {};
  if (wantRivers && rawGauges && rawGauges.length > 0) {
    try {
      const { month, day } = easternMonthDay(now);
      const sites = rawGauges
        .filter((gauge) => state === 'all' || freshwaterStateCode(gauge.state) === state)
        .map((gauge) => gauge.site);
      if (sites.length > 0) medians = await loadDailyMedians(sites, month, day);
    } catch (error) {
      console.error('USGS daily medians did not load', error);
    }
  }

  const year = Number(easternDate(now).slice(0, 4));
  const stockingNote = nyStock
    ? `Actual stockings for ${nyStock.year}. The file has a month, not a day.${Number(nyStock.year) < year ? ' The newer season is not in this file yet.' : ''}`
    : null;

  let parkingError: string | null = null;
  if (wantParking && problems.includes('Angler parking is unavailable.')) {
    parkingError = 'Angler parking is unavailable.';
  }

  return {
    gauges: rawGauges ? (wantRivers ? withVerdicts(rawGauges, medians) : rawGauges) : [],
    lakes: lakes ?? [],
    nyStocking: nyStock?.rows ?? [],
    meStocking: maine?.rows ?? [],
    nyDec: nyDecLoad ?? [],
    njWaters: njWatersLoad ?? [],
    meDashboard: meDashboardLoad ?? [],
    nhWaters: nhWatersLoad ?? [],
    ctDeep: ctDeepLoad ?? [],
    ma: maLoad ?? [],
    paPfbc: paPfbcLoad ?? [],
    riDem: riDemLoad ?? [],
    parking: wantParking ? parking?.areas ?? [] : [],
    vt: vtLoad ?? [],
    stockingYear: nyStock?.year ?? null,
    parkingError,
    parkingTruncated: parking?.truncated ?? false,
    stockingNote,
    stockingTruncated: nyStock?.truncated ?? false,
    problems,
  };
}

/** All freshwater board rows for site search (same sources as `/fishing/freshwater`). */
export async function loadFreshwaterCatalogRows(): Promise<FreshwaterRow[]> {
  const now = Date.now();
  const loaded = await loadFreshwater('all', 'all', now);
  const listing = assembleFreshwaterRows('all', 'all', {
    gauges: loaded.gauges,
    lakes: loaded.lakes,
    nyStocking: loaded.nyStocking,
    meStocking: loaded.meStocking,
    nyDec: loaded.nyDec,
    njWaters: loaded.njWaters,
    meDashboard: loaded.meDashboard,
    nhWaters: loaded.nhWaters,
    ctDeep: loaded.ctDeep,
    ma: loaded.ma,
    paPfbc: loaded.paPfbc,
    riDem: loaded.riDem,
    parking: loaded.parking,
    vt: loaded.vt,
    stockingYear: loaded.stockingYear,
  });
  const layout = freshwaterLayout('all', 'all');
  return hydrateWireRows(rowsForBoardCache(layout, listing.rows));
}

async function readOrNull<T>(work: Promise<T>, problem: string | null, problems: string[]): Promise<T | null> {
  try {
    return await work;
  } catch (error) {
    console.error(problem ?? 'Freshwater data did not load', error);
    if (problem) problems.push(problem);
    return null;
  }
}

export { readFreshwaterBoardQuery };