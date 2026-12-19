/**
 * Freshwater board rows for catalog import — calls fetch helpers directly (no Next unstable_cache).
 */
import { easternDate } from '@/lib/fishing/clock';
import { easternMonthDay, fetchDailyMedians } from '@/lib/fishing/daily-stats';
import { withVerdicts } from '@/lib/fishing/flow-verdict';
import { rowsForBoardCache } from '@/lib/fishing/freshwater-board-cache';
import { hydrateWireRows } from '@/lib/fishing/freshwater-page-data';
import { assembleFreshwaterRows, freshwaterLayout, type FreshwaterRow } from '@/lib/fishing/freshwater-rows';
import { fetchCtDashboardRows } from '@/lib/fishing/ct-waters-deep';
import { fetchFishingLakes } from '@/lib/fishing/lakes';
import { fetchMaineStocking } from '@/lib/fishing/stocking';
import { fetchMeDashboardRows } from '@/lib/fishing/me-waters-dashboard';
import { fetchNhDashboardRows } from '@/lib/fishing/nh-waters';
import { fetchNjDashboardRows } from '@/lib/fishing/nj-waters';
import { fetchNyDecDashboardRows } from '@/lib/fishing/ny-waters-dec';
import { fetchRiDashboardRows } from '@/lib/fishing/ri-waters-dem';
import { fetchVtDashboardRows } from '@/lib/fishing/vt-waters';
import { fetchPaPfbcDashboardRows } from '@/lib/fishing/pa-waters-pfbc';
import { fetchParking } from '@/lib/fishing/pfr';
import { fetchMaDashboardRows } from '@/lib/fishing/ma-waters';
import { fetchActualStocking } from '@/lib/fishing/stocking';
import { fetchGaugeSource } from '@/lib/fishing/usgs';

async function readOrNull<T>(work: Promise<T>): Promise<T | null> {
  try {
    return await work;
  } catch (error) {
    console.error('Freshwater import slice failed', error);
    return null;
  }
}

export async function loadFreshwaterCatalogRowsForImport(): Promise<FreshwaterRow[]> {
  const now = Date.now();
  const state = 'all' as const;
  const tab = 'all' as const;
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
    readOrNull(fetchGaugeSource(now)),
    readOrNull(fetchFishingLakes()),
    readOrNull(fetchActualStocking()),
    readOrNull(fetchNyDecDashboardRows()),
    readOrNull(fetchNjDashboardRows()),
    readOrNull(fetchRiDashboardRows()),
    readOrNull(fetchNhDashboardRows()),
    readOrNull(fetchCtDashboardRows()),
    readOrNull(fetchVtDashboardRows()),
    readOrNull(fetchMaDashboardRows()),
    readOrNull(fetchPaPfbcDashboardRows()),
    readOrNull(fetchMeDashboardRows()),
    readOrNull(fetchMaineStocking()),
    readOrNull(fetchParking()),
  ]);

  let medians: Record<string, number> = {};
  if (rawGauges && rawGauges.length > 0) {
    try {
      const { month, day } = easternMonthDay(now);
      const sites = rawGauges.map((gauge) => gauge.site);
      if (sites.length > 0) medians = await fetchDailyMedians(sites, month, day);
    } catch (error) {
      console.error('USGS daily medians did not load during import', error);
      problems.push('USGS medians unavailable');
    }
  }

  const gauges = rawGauges ? withVerdicts(rawGauges, medians) : [];

  const listing = assembleFreshwaterRows(state, tab, {
    gauges,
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
    parking: parking?.areas ?? [],
    vt: vtLoad ?? [],
    stockingYear: nyStock?.year ?? null,
  });

  if (problems.length) console.warn('Freshwater import:', problems.join('; '));

  const layout = freshwaterLayout(state, tab);
  return hydrateWireRows(rowsForBoardCache(layout, listing.rows));
}