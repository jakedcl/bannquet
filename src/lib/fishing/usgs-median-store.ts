import 'server-only';

import { sql } from 'drizzle-orm';
import { getDb, isDatabaseConfigured } from '@/db';
import { usgsFlowMedianSnapshots } from '@/db/schema';
import { easternMonthDay, fetchDailyMedians } from '@/lib/fishing/daily-stats';
import { MOUNTAIN_GAUGES } from '@/lib/fishing/gauges';

export function pickSiteMedians(stored: Record<string, number>, sites: string[]): Record<string, number> {
  const out: Record<string, number> = {};
  for (const site of sites) {
    const value = stored[site];
    if (value != null && Number.isFinite(value)) out[site] = value;
  }
  return out;
}

export async function readStoredFlowMedians(
  month: number,
  day: number,
  sites: string[],
): Promise<Record<string, number>> {
  if (!isDatabaseConfigured() || sites.length === 0) return {};

  const db = getDb();
  const rows = await db
    .select({ medians: usgsFlowMedianSnapshots.medians })
    .from(usgsFlowMedianSnapshots)
    .where(sql`${usgsFlowMedianSnapshots.month} = ${month} AND ${usgsFlowMedianSnapshots.day} = ${day}`)
    .limit(1);

  const stored = rows[0]?.medians ?? {};
  return pickSiteMedians(stored, sites);
}

export async function writeFlowMedianSnapshot(
  month: number,
  day: number,
  medians: Record<string, number>,
): Promise<void> {
  const db = getDb();
  await db
    .insert(usgsFlowMedianSnapshots)
    .values({ month, day, medians, refreshedAt: new Date() })
    .onConflictDoUpdate({
      target: [usgsFlowMedianSnapshots.month, usgsFlowMedianSnapshots.day],
      set: { medians, refreshedAt: new Date() },
    });
}

/** Read persisted medians only — USGS is refreshed by `/api/cron/usgs-flow-medians`. */
export async function loadDailyMedians(
  sites: string[],
  month: number,
  day: number,
): Promise<Record<string, number>> {
  try {
    return await readStoredFlowMedians(month, day, sites);
  } catch (error) {
    console.error('USGS flow medians store read failed', error);
    return {};
  }
}

export async function refreshUsgsFlowMedians(now = Date.now()): Promise<{
  month: number;
  day: number;
  siteCount: number;
  medianCount: number;
  fetchMs: number;
}> {
  const { month, day } = easternMonthDay(now);
  const sites = MOUNTAIN_GAUGES.map((gauge) => gauge.site);
  const fetchStart = performance.now();
  const medians = await fetchDailyMedians(sites, month, day);
  const fetchMs = Math.round(performance.now() - fetchStart);
  await writeFlowMedianSnapshot(month, day, medians);
  return { month, day, siteCount: sites.length, medianCount: Object.keys(medians).length, fetchMs };
}