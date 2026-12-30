import { AsyncLocalStorage } from 'node:async_hooks';
import { and, count, gte, lt, sql } from 'drizzle-orm';
import { getDb, isDatabaseConfigured } from '@/db';
import { askUsage } from '@/db/schema';
import {
  ASK_DAILY_REQUEST_CAP,
  ASK_DAILY_SPEND_USD_CAP,
  ASK_DAILY_TOTALS_MEMO_MS,
  ASK_MODEL,
} from '@/lib/ask/config';
import { estimateAskSpendUsd } from '@/lib/ask/rate-limit';

export type AskDayTotals = { requests: number; spendUsd: number };

export type AskUsageRow = {
  createdAt: Date;
  inputTokens: number;
  outputTokens: number;
  estimatedUsd: number;
  model: string;
  toolCallCount: number;
};

export type AskUsageStore = {
  todayTotals(dayStart: Date, dayEnd: Date): Promise<AskDayTotals>;
  record(row: AskUsageRow): Promise<void>;
  dailyTotalsSince(since: Date): Promise<Array<{ day: string } & AskDayTotals>>;
};

export type DailyCapResult =
  | { ok: true }
  | { ok: false; reason: 'requests' | 'spend' | 'unavailable' };

export type AskSpendSummary = {
  today: AskDayTotals;
  last7Days: AskDayTotals;
  thisMonth: AskDayTotals;
  days: Array<{ day: string } & AskDayTotals>;
  requestCap: number;
  spendCapUsd: number;
};

type Memo = { day: string; totals: AskDayTotals; fetchedAt: number };

type TestUsageContext = { store: AskUsageStore; memo: Memo | null };

let memo: Memo | null = null;
const testUsage = new AsyncLocalStorage<TestUsageContext>();

function utcDay(now: number): string {
  return new Date(now).toISOString().slice(0, 10);
}

export function utcDayBounds(now = Date.now()): { day: string; start: Date; end: Date } {
  const day = utcDay(now);
  const start = new Date(`${day}T00:00:00.000Z`);
  const end = new Date(start.getTime() + 24 * 60 * 60 * 1000);
  return { day, start, end };
}

function utcMonthStart(now: number): Date {
  const iso = new Date(now).toISOString();
  return new Date(`${iso.slice(0, 7)}-01T00:00:00.000Z`);
}

function asNumber(value: unknown): number {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string' && value.trim()) {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) return parsed;
  }
  return 0;
}

function emptyTotals(): AskDayTotals {
  return { requests: 0, spendUsd: 0 };
}

function addTotals(into: AskDayTotals, row: AskDayTotals): void {
  into.requests += row.requests;
  into.spendUsd += row.spendUsd;
}

const postgresStore: AskUsageStore = {
  async todayTotals(dayStart, dayEnd) {
    if (!isDatabaseConfigured()) {
      throw new Error('DATABASE_URL is not set');
    }
    const [row] = await getDb()
      .select({
        requests: count(),
        spendUsd: sql<string>`coalesce(sum(${askUsage.estimatedUsd}), 0)`,
      })
      .from(askUsage)
      .where(and(gte(askUsage.createdAt, dayStart), lt(askUsage.createdAt, dayEnd)));
    return {
      requests: asNumber(row?.requests),
      spendUsd: asNumber(row?.spendUsd),
    };
  },

  async record(row) {
    if (!isDatabaseConfigured()) {
      throw new Error('DATABASE_URL is not set');
    }
    await getDb().insert(askUsage).values({
      createdAt: row.createdAt,
      inputTokens: row.inputTokens,
      outputTokens: row.outputTokens,
      estimatedUsd: row.estimatedUsd,
      model: row.model,
      toolCallCount: row.toolCallCount,
    });
  },

  async dailyTotalsSince(since) {
    if (!isDatabaseConfigured()) {
      throw new Error('DATABASE_URL is not set');
    }
    const dayExpr = sql<string>`(${askUsage.createdAt} at time zone 'UTC')::date::text`;
    const rows = await getDb()
      .select({
        day: dayExpr,
        requests: count(),
        spendUsd: sql<string>`coalesce(sum(${askUsage.estimatedUsd}), 0)`,
      })
      .from(askUsage)
      .where(gte(askUsage.createdAt, since))
      .groupBy(dayExpr)
      .orderBy(dayExpr);
    return rows.map((row) => ({
      day: row.day,
      requests: asNumber(row.requests),
      spendUsd: asNumber(row.spendUsd),
    }));
  },
};

function store(): AskUsageStore {
  return testUsage.getStore()?.store ?? postgresStore;
}

function currentMemo(): Memo | null {
  const test = testUsage.getStore();
  return test ? test.memo : memo;
}

function setMemo(next: Memo | null): void {
  const test = testUsage.getStore();
  if (test) test.memo = next;
  else memo = next;
}

/** Test-only: run with an in-memory usage store, isolated from other tests. */
export function runWithAskUsageStoreForTests<T>(usageStore: AskUsageStore, fn: () => T): T {
  return testUsage.run({ store: usageStore, memo: null }, fn);
}

/** Test-only: drop the in-memory daily totals memo. */
export function resetAskSpendMemo(): void {
  setMemo(null);
}

export function createMemoryAskUsageStore(rows: AskUsageRow[] = []): AskUsageStore & { rows: AskUsageRow[] } {
  const stored = [...rows];
  return {
    rows: stored,
    async todayTotals(dayStart, dayEnd) {
      const totals = emptyTotals();
      for (const row of stored) {
        if (row.createdAt >= dayStart && row.createdAt < dayEnd) {
          totals.requests += 1;
          totals.spendUsd += row.estimatedUsd;
        }
      }
      return totals;
    },
    async record(row) {
      stored.push(row);
    },
    async dailyTotalsSince(since) {
      const byDay = new Map<string, AskDayTotals>();
      for (const row of stored) {
        if (row.createdAt < since) continue;
        const day = utcDay(row.createdAt.getTime());
        const totals = byDay.get(day) ?? emptyTotals();
        totals.requests += 1;
        totals.spendUsd += row.estimatedUsd;
        byDay.set(day, totals);
      }
      return [...byDay.entries()]
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([day, totals]) => ({ day, ...totals }));
    },
  };
}

async function readTodayTotals(now: number): Promise<AskDayTotals> {
  const { day, start, end } = utcDayBounds(now);
  const cached = currentMemo();
  if (cached && cached.day === day && now - cached.fetchedAt < ASK_DAILY_TOTALS_MEMO_MS) {
    return cached.totals;
  }
  const totals = await store().todayTotals(start, end);
  setMemo({ day, totals, fetchedAt: now });
  return totals;
}

/**
 * Shared daily cap across every server instance. Reads one indexed aggregate
 * and reuses it for ASK_DAILY_TOTALS_MEMO_MS. A failed read refuses Ask.
 */
export async function checkAskDailyCap(now = Date.now()): Promise<DailyCapResult> {
  try {
    const totals = await readTodayTotals(now);
    if (totals.requests >= ASK_DAILY_REQUEST_CAP) return { ok: false, reason: 'requests' };
    if (totals.spendUsd >= ASK_DAILY_SPEND_USD_CAP) return { ok: false, reason: 'spend' };
    return { ok: true };
  } catch (error) {
    console.error('Ask daily cap read failed', error);
    return { ok: false, reason: 'unavailable' };
  }
}

export async function recordAskAnswer(input: {
  inputTokens: number;
  outputTokens: number;
  toolCallCount: number;
  model?: string;
  now?: number;
}): Promise<void> {
  const now = input.now ?? Date.now();
  const estimatedUsd = estimateAskSpendUsd(input.inputTokens, input.outputTokens);
  const row: AskUsageRow = {
    createdAt: new Date(now),
    inputTokens: Math.max(0, Math.round(input.inputTokens)),
    outputTokens: Math.max(0, Math.round(input.outputTokens)),
    estimatedUsd,
    model: input.model ?? ASK_MODEL,
    toolCallCount: Math.max(0, Math.round(input.toolCallCount)),
  };
  try {
    await store().record(row);
    const { day } = utcDayBounds(now);
    const cached = currentMemo();
    if (cached && cached.day === day) {
      setMemo({
        ...cached,
        totals: {
          requests: cached.totals.requests + 1,
          spendUsd: cached.totals.spendUsd + estimatedUsd,
        },
      });
    }
  } catch (error) {
    console.error('Ask usage record failed', error);
  }
}

export async function loadAskSpendSummary(now = Date.now()): Promise<AskSpendSummary> {
  const { day, start } = utcDayBounds(now);
  const monthStart = utcMonthStart(now);
  const weekStart = new Date(start.getTime() - 6 * 24 * 60 * 60 * 1000);
  const since = weekStart < monthStart ? weekStart : monthStart;
  const days = await store().dailyTotalsSince(since);
  const today = emptyTotals();
  const last7Days = emptyTotals();
  const thisMonth = emptyTotals();
  const weekStartDay = utcDay(weekStart.getTime());
  const monthStartDay = utcDay(monthStart.getTime());
  for (const row of days) {
    if (row.day === day) addTotals(today, row);
    if (row.day >= weekStartDay) addTotals(last7Days, row);
    if (row.day >= monthStartDay) addTotals(thisMonth, row);
  }
  return {
    today,
    last7Days,
    thisMonth,
    days: days.filter((row) => row.day >= weekStartDay),
    requestCap: ASK_DAILY_REQUEST_CAP,
    spendCapUsd: ASK_DAILY_SPEND_USD_CAP,
  };
}
