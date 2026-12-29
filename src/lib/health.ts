/**
 * Production health checks: the database plus a short, cached ping of key feeds.
 * The route caches the result for a minute so frequent hits do not hammer upstreams.
 */

import { sql } from 'drizzle-orm';
import { getDb, isDatabaseConfigured } from '@/db';

export const HEALTH_CACHE_MS = 60_000;
export const FEED_TIMEOUT_MS = 4_000;
/** NWS api.weather.gov is slow to answer at times; one retry cuts flaky uptime issues. */
export const NWS_FEED_TIMEOUT_MS = 9_000;

const USER_AGENT = 'Bannquet (admin@bannquet.com)';

export type CheckResult = {
  ok: boolean;
  durationMs: number;
  status?: number | null;
  error?: string;
};

export type HealthReport = {
  ok: boolean;
  checkedAt: string;
  cached: boolean;
  checks: {
    database: CheckResult;
    nws: CheckResult;
    usgs: CheckResult;
    dec: CheckResult;
    coops: CheckResult;
  };
};

export type HealthFeedId = Exclude<keyof HealthReport['checks'], 'database'>;

type FeedDef = {
  id: HealthFeedId;
  url: string;
};

/** Lightweight, stable endpoints used only to see whether the feed answers. */
export const HEALTH_FEEDS: readonly FeedDef[] = [
  { id: 'nws', url: 'https://api.weather.gov/' },
  { id: 'usgs', url: 'https://api.waterdata.usgs.gov/ogcapi/v0/' },
  {
    id: 'dec',
    url: 'https://gisservices.dec.ny.gov/arcgis/rest/services/dil/dil_trails/MapServer?f=json',
  },
  {
    id: 'coops',
    url: 'https://api.tidesandcurrents.noaa.gov/mdapi/prod/webapi/stations/8518750.json',
  },
];

type CacheEntry = { report: HealthReport; expiresAt: number };

let cache: CacheEntry | undefined;

export function resetHealthCache(): void {
  cache = undefined;
}

export type HealthOptions = {
  fetchImpl?: typeof fetch;
  checkDatabase?: () => Promise<void>;
  timeoutMs?: number;
  now?: number;
  skipCache?: boolean;
};

async function defaultCheckDatabase(): Promise<void> {
  if (!isDatabaseConfigured()) {
    throw new Error('DATABASE_URL is not set');
  }
  await getDb().execute(sql`select 1`);
}

async function pingFeedOnce(
  feed: FeedDef,
  fetchImpl: typeof fetch,
  timeoutMs: number,
): Promise<CheckResult> {
  const started = Date.now();
  try {
    const response = await fetchImpl(feed.url, {
      headers: { Accept: 'application/json', 'User-Agent': USER_AGENT },
      cache: 'no-store',
      signal: AbortSignal.timeout(timeoutMs),
    });
    try {
      await response.body?.cancel();
    } catch {
      // Status is enough; do not download a large body.
    }
    const durationMs = Date.now() - started;
    if (!response.ok) {
      return { ok: false, status: response.status, durationMs, error: `HTTP ${response.status}` };
    }
    return { ok: true, status: response.status, durationMs };
  } catch (err) {
    return {
      ok: false,
      status: null,
      durationMs: Date.now() - started,
      error: err instanceof Error ? err.message : String(err),
    };
  }
}

async function pingFeed(
  feed: FeedDef,
  fetchImpl: typeof fetch,
  timeoutMs: number,
): Promise<CheckResult> {
  const feedTimeoutMs = feed.id === 'nws' ? Math.max(timeoutMs, NWS_FEED_TIMEOUT_MS) : timeoutMs;
  const attempts = feed.id === 'nws' ? 2 : 1;
  let last: CheckResult | undefined;
  for (let attempt = 0; attempt < attempts; attempt++) {
    last = await pingFeedOnce(feed, fetchImpl, feedTimeoutMs);
    if (last.ok) return last;
    if (attempt < attempts - 1) {
      await new Promise((resolve) => setTimeout(resolve, 400));
    }
  }
  return last!;
}

async function runHealthChecks(options: HealthOptions, now: number): Promise<HealthReport> {
  const fetchImpl = options.fetchImpl ?? fetch;
  const checkDatabase = options.checkDatabase ?? defaultCheckDatabase;
  const timeoutMs = options.timeoutMs ?? FEED_TIMEOUT_MS;

  const dbStarted = Date.now();
  let database: CheckResult;
  try {
    await checkDatabase();
    database = { ok: true, durationMs: Date.now() - dbStarted };
  } catch (err) {
    database = {
      ok: false,
      durationMs: Date.now() - dbStarted,
      error: err instanceof Error ? err.message : String(err),
    };
  }

  const feedResults = await Promise.all(
    HEALTH_FEEDS.map(async (feed) => [feed.id, await pingFeed(feed, fetchImpl, timeoutMs)] as const),
  );
  const checks = { database } as HealthReport['checks'];
  for (const [id, result] of feedResults) {
    checks[id] = result;
  }

  const ok = database.ok && feedResults.every(([, result]) => result.ok);
  return {
    ok,
    checkedAt: new Date(now).toISOString(),
    cached: false,
    checks,
  };
}

export async function getHealthReport(options: HealthOptions = {}): Promise<HealthReport> {
  const now = options.now ?? Date.now();
  if (!options.skipCache && cache && cache.expiresAt > now) {
    return { ...cache.report, cached: true };
  }
  const report = await runHealthChecks(options, now);
  cache = { report, expiresAt: now + HEALTH_CACHE_MS };
  return report;
}
