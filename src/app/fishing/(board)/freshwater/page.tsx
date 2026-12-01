import Link from 'next/link';
import { FreshwaterBoard } from '@/components/fishing/FreshwaterBoard';
import { Card } from '@/components/hub/Card';
import PageWrapper from '@/components/ui/PageWrapper';
import { easternDate } from '@/lib/fishing/clock';
import { easternMonthDay, loadDailyMedians } from '@/lib/fishing/daily-stats';
import { withVerdicts } from '@/lib/fishing/flow-verdict';
import { assembleFreshwaterRows, freshwaterLayout } from '@/lib/fishing/freshwater-rows';
import {
  FRESHWATER_STATE_FILTERS,
  freshwaterHref,
  freshwaterStateCode,
  readFreshwaterState,
  readFreshwaterTab,
  type FreshwaterStateFilter,
  type FreshwaterTab,
  type OutboundLink,
} from '@/lib/fishing/freshwater-states';
import { loadCtDashboardRows } from '@/lib/fishing/ct-waters-deep';
import { loadFishingLakes, type FishingLake } from '@/lib/fishing/lakes';
import type { MaineStockingRow } from '@/lib/fishing/maine-stocking';
import { loadMeDashboardRows } from '@/lib/fishing/me-waters-dashboard';
import { loadNhDashboardRows } from '@/lib/fishing/nh-waters';
import { loadNjDashboardRows } from '@/lib/fishing/nj-waters';
import { loadNyDecDashboardRows } from '@/lib/fishing/ny-waters-dec';
import { loadRiDashboardRows } from '@/lib/fishing/ri-waters-dem';
import { loadVtDashboardRows } from '@/lib/fishing/vt-waters';
import { loadPaPfbcDashboardRows } from '@/lib/fishing/pa-waters-pfbc';
import type { CtDashboardRow } from '@/lib/fishing/ct-waters-deep';
import { loadParkingAreas, type ParkingArea } from '@/lib/fishing/pfr';
import type { NhDashboardRow } from '@/lib/fishing/nh-waters';
import type { NyDecDashboardRow } from '@/lib/fishing/ny-waters-dec';
import type { RiDashboardRow } from '@/lib/fishing/ri-waters-dem';
import { loadMaDashboardRows, type MaDashboardRow } from '@/lib/fishing/ma-waters';
import type { PaPfbcDashboardRow } from '@/lib/fishing/pa-waters-pfbc';
import type { GaugeView } from '@/lib/fishing/readings';
import { loadActualStocking, loadMaineStocking, type ActualStocking } from '@/lib/fishing/stocking';
import { TROUT_CHECKED, TROUT_SOURCE, troutStreamStatus } from '@/lib/fishing/trout';
import { loadMountainGauges } from '@/lib/fishing/usgs';
import { chipClass } from '@/components/hub/Button';
import { HubPage } from '@/components/hub/Page';

export const metadata = { title: 'Freshwater fishing' };

export const dynamic = 'force-dynamic';

const TABS: { id: FreshwaterTab; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'rivers', label: 'Rivers' },
  { id: 'lakes', label: 'Lakes & ponds' },
  { id: 'stocking', label: 'Stocking' },
];

function pillClass(on: boolean): string {
  return chipClass(on, 'min-h-10');
}

export default async function FreshwaterPage({
  searchParams,
}: {
  searchParams: Promise<{ state?: string; tab?: string }>;
}) {
  const query = await searchParams;
  const state = readFreshwaterState(query.state);
  const tab = readFreshwaterTab(query.tab);
  // eslint-disable-next-line react-hooks/purity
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
  const trout = troutStreamStatus(easternDate(now));
  const showTrout = (state === 'all' || state === 'ny') && (tab === 'all' || tab === 'rivers');

  return (
    <PageWrapper>
      <HubPage title="Freshwater" eyebrow="Fishing" width="6xl">
        <div className="flex gap-2 max-md:flex-nowrap max-md:overflow-x-auto md:flex-wrap" role="group" aria-label="State">
          {FRESHWATER_STATE_FILTERS.map((item) => (
            <Link key={item.code} href={freshwaterHref(item.code, tab)} aria-current={item.code === state ? 'page' : undefined} className={pillClass(item.code === state)}>
              {item.label}
            </Link>
          ))}
        </div>
        <div className="flex gap-2 max-md:flex-nowrap max-md:overflow-x-auto md:flex-wrap" role="group" aria-label="Freshwater">
          {TABS.map((item) => (
            <Link key={item.id} href={freshwaterHref(state, item.id)} aria-current={item.id === tab ? 'page' : undefined} className={pillClass(item.id === tab)}>
              {item.label}
            </Link>
          ))}
        </div>
        <Card>
          {showTrout ? (
            <p className="mb-4 text-sm">
              <span className="font-bold">{trout.title}.</span> {trout.detail}{' '}
              <a href={TROUT_SOURCE} target="_blank" rel="noopener noreferrer" className="underline">
                Last checked {TROUT_CHECKED}
              </a>
            </p>
          ) : null}
          {loaded.stockingNote ? <p className="mb-3 text-sm">{loaded.stockingNote}</p> : null}
          {loaded.problems.map((problem) => <p key={problem} className="mb-3 text-sm font-bold">{problem}</p>)}
          {loaded.parkingError ? <p className="mb-3 text-sm font-bold">{loaded.parkingError}</p> : null}
          {loaded.parkingTruncated ? <p className="mb-3 text-sm font-bold">The parking list hit the request limit, so it may be incomplete.</p> : null}
          <FreshwaterBoard rows={listing.rows} layout={freshwaterLayout(state, tab)} />
          {loaded.stockingTruncated ? <p className="mt-3 text-sm font-bold">The stocking list hit the request limit.</p> : null}
          <Outbound links={listing.sourceLinks.length > 0 ? listing.sourceLinks : listing.emptyLinks} />
        </Card>
      </HubPage>
    </PageWrapper>
  );
}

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
  // Stocking files have no coordinates. Lakes and gauges are the name catalog.
  const rawGauges = (wantRivers || wantNyStock)
    ? await readOrNull(loadMountainGauges(), wantRivers ? 'River readings are unavailable.' : null, problems)
    : [];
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

  const lakes = (wantLakes || wantNyStock)
    ? await readOrNull(
      loadFishingLakes(),
      wantLakes ? 'NY lakes are unavailable.' : 'Lake locations are unavailable, so some stocking pins are missing.',
      problems,
    )
    : [];
  const nyStock = wantNyStock ? await readOrNull(loadActualStocking(), 'NY stocking is unavailable.', problems) : null;
  const nyDecLoad = wantNyDec ? await readOrNull(loadNyDecDashboardRows(), 'NY DEC fishing layers are unavailable.', problems) : null;
  const njWatersLoad = wantNjWaters
    ? await readOrNull(loadNjDashboardRows(), 'NJ freshwater layers are unavailable.', problems)
    : null;
  const riDemLoad = wantRiDem ? await readOrNull(loadRiDashboardRows(), 'RI DEM fishing layers are unavailable.', problems) : null;
  const nhWatersLoad = wantNhWaters
    ? await readOrNull(loadNhDashboardRows(), 'NH Fish & Game fishing layers are unavailable.', problems)
    : null;
  const ctDeepLoad = wantCtDeep ? await readOrNull(loadCtDashboardRows(), 'Connecticut DEEP fishing layers are unavailable.', problems) : null;
  const vtLoad = wantVt ? await readOrNull(loadVtDashboardRows(), 'Vermont ANR fishing layers are unavailable.', problems) : null;
  const maLoad = wantMaGis
    ? await readOrNull(loadMaDashboardRows(), 'Massachusetts fishing layers are unavailable.', problems)
    : null;
  const paPfbcLoad = wantPaPfbc
    ? await readOrNull(loadPaPfbcDashboardRows(), 'Pennsylvania PFBC layers are unavailable.', problems)
    : null;
  const meDashboardLoad = wantMeDashboard
    ? await readOrNull(loadMeDashboardRows(), 'Maine fishing GIS layers are unavailable.', problems)
    : null;
  const maine = wantMeStock ? await readOrNull(loadMaineStocking(), 'Maine stocking is unavailable.', problems) : null;
  let parking: Awaited<ReturnType<typeof loadParkingAreas>> | null = null;
  let parkingError: string | null = null;
  if (wantParking) {
    try {
      parking = await loadParkingAreas();
    } catch (error) {
      console.error('Angler parking did not load', error);
      parkingError = 'Angler parking is unavailable.';
    }
  }

  const year = Number(easternDate(now).slice(0, 4));
  const stockingNote = nyStock
    ? `Actual stockings for ${nyStock.year}. The file has a month, not a day.${Number(nyStock.year) < year ? ' The newer season is not in this file yet.' : ''}`
    : null;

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

async function readOrNull<T>(work: Promise<T>, problem: string | null, problems: string[]): Promise<T | null> {
  try {
    return await work;
  } catch (error) {
    console.error(problem ?? 'Freshwater data did not load', error);
    if (problem) problems.push(problem);
    return null;
  }
}

function Outbound({ links }: { links: OutboundLink[] }) {
  if (links.length === 0) return null;
  return (
    <ul className="mt-3 space-y-2">
      {links.map((link) => (
        <li key={link.href} className="text-sm">
          <a href={link.href} target="_blank" rel="noopener noreferrer" className="font-bold underline">{link.label}</a>
          {' '}
          {link.note}
        </li>
      ))}
    </ul>
  );
}
