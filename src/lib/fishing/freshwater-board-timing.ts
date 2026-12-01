import { fetchNhDashboardRows } from '@/lib/fishing/nh-waters';
import { fetchRiDashboardRows } from '@/lib/fishing/ri-waters-dem';
import { loadCtDashboardRows } from '@/lib/fishing/ct-waters-deep';
import { loadMaDashboardRows } from '@/lib/fishing/ma-waters';
import { loadMeDashboardRows } from '@/lib/fishing/me-waters-dashboard';
import { loadNjDashboardRows } from '@/lib/fishing/nj-waters';
import { loadNyDecDashboardRows } from '@/lib/fishing/ny-waters-dec';
import { loadPaPfbcDashboardRows } from '@/lib/fishing/pa-waters-pfbc';
import { loadVtDashboardRows } from '@/lib/fishing/vt-waters';
import { loadActualStocking, loadMaineStocking } from '@/lib/fishing/stocking';
import { loadFishingLakes } from '@/lib/fishing/lakes';
import { loadMountainGauges } from '@/lib/fishing/usgs';
import { loadParkingAreas } from '@/lib/fishing/pfr';
import { easternMonthDay } from '@/lib/fishing/daily-stats';
import { loadDailyMedians } from '@/lib/fishing/usgs-median-store';

export type LoaderTiming = { id: string; ms: number; ok: boolean };

async function timeOne(id: string, work: () => Promise<unknown>): Promise<LoaderTiming> {
  const start = performance.now();
  try {
    await work();
    return { id, ms: Math.round(performance.now() - start), ok: true };
  } catch {
    return { id, ms: Math.round(performance.now() - start), ok: false };
  }
}

/** Cold-load timings for the All / All fan-out (Next request context — uses unstable_cache wrappers). */
export async function timeFreshwaterAllLoaders(now: number): Promise<{
  sequentialMs: number;
  parallelMs: number;
  loaders: LoaderTiming[];
}> {
  const jobs: { id: string; run: () => Promise<unknown> }[] = [
    { id: 'usgs-gauges', run: () => loadMountainGauges() },
    { id: 'ny-lakes', run: () => loadFishingLakes() },
    { id: 'ny-stocking', run: () => loadActualStocking() },
    { id: 'ny-dec', run: () => loadNyDecDashboardRows() },
    { id: 'nj-waters', run: () => loadNjDashboardRows() },
    { id: 'ri-dem', run: () => fetchRiDashboardRows() },
    { id: 'nh-waters', run: () => fetchNhDashboardRows() },
    { id: 'ct-deep', run: () => loadCtDashboardRows() },
    { id: 'vt-waters', run: () => loadVtDashboardRows() },
    { id: 'ma-waters', run: () => loadMaDashboardRows() },
    { id: 'pa-pfbc', run: () => loadPaPfbcDashboardRows() },
    { id: 'me-dashboard', run: () => loadMeDashboardRows() },
    { id: 'me-stocking', run: () => loadMaineStocking() },
    { id: 'ny-parking', run: () => loadParkingAreas() },
  ];

  const sequentialStart = performance.now();
  for (const job of jobs) {
    await job.run();
  }
  const sequentialMs = Math.round(performance.now() - sequentialStart);

  const parallelStart = performance.now();
  const loaders = await Promise.all(jobs.map((job) => timeOne(job.id, job.run)));
  const parallelMs = Math.round(performance.now() - parallelStart);

  const gauges = await loadMountainGauges();
  const { month, day } = easternMonthDay(now);
  const sites = gauges.map((gauge) => gauge.site);
  const mediansTiming = await timeOne('usgs-medians', () => loadDailyMedians(sites, month, day));
  loaders.push(mediansTiming);

  return { sequentialMs, parallelMs, loaders };
}