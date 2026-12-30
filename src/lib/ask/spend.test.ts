import assert from 'node:assert/strict';
import test from 'node:test';
import {
  ASK_DAILY_REQUEST_CAP,
  ASK_DAILY_SPEND_USD_CAP,
  ASK_DAILY_TOTALS_MEMO_MS,
  ASK_MODEL,
} from '@/lib/ask/config';
import { estimateAskSpendUsd } from '@/lib/ask/rate-limit';
import {
  checkAskDailyCap,
  createMemoryAskUsageStore,
  loadAskSpendSummary,
  recordAskAnswer,
  resetAskSpendMemo,
  runWithAskUsageStoreForTests,
  utcDayBounds,
  type AskUsageStore,
} from '@/lib/ask/spend';

test('the shared daily request cap refuses the next Ask call', async () => {
  const store = createMemoryAskUsageStore();
  await runWithAskUsageStoreForTests(store, async () => {
    const now = Date.parse('2026-12-30T15:00:00.000Z');
    for (let i = 0; i < ASK_DAILY_REQUEST_CAP; i += 1) {
      await recordAskAnswer({ inputTokens: 10, outputTokens: 10, toolCallCount: 1, now });
    }
    resetAskSpendMemo();
    const blocked = await checkAskDailyCap(now);
    assert.equal(blocked.ok, false);
    if (!blocked.ok) assert.equal(blocked.reason, 'requests');
    assert.equal(store.rows.length, ASK_DAILY_REQUEST_CAP);
  });
});

test('the shared daily spend cap refuses Ask after the dollar limit', async () => {
  const store = createMemoryAskUsageStore();
  await runWithAskUsageStoreForTests(store, async () => {
    const now = Date.parse('2026-12-30T15:00:00.000Z');
    const outputTokens = (ASK_DAILY_SPEND_USD_CAP / 0.5) * 1_000_000;
    await recordAskAnswer({ inputTokens: 0, outputTokens, toolCallCount: 0, now });
    resetAskSpendMemo();
    const blocked = await checkAskDailyCap(now);
    assert.equal(blocked.ok, false);
    if (!blocked.ok) assert.equal(blocked.reason, 'spend');
  });
});

test('the daily cap rolls at UTC midnight', async () => {
  const store = createMemoryAskUsageStore();
  await runWithAskUsageStoreForTests(store, async () => {
    const before = Date.parse('2026-12-30T23:59:00.000Z');
    for (let i = 0; i < ASK_DAILY_REQUEST_CAP; i += 1) {
      await recordAskAnswer({ inputTokens: 1, outputTokens: 1, toolCallCount: 0, now: before });
    }
    resetAskSpendMemo();
    assert.equal((await checkAskDailyCap(before)).ok, false);
    const after = Date.parse('2026-12-31T00:00:00.000Z');
    assert.equal((await checkAskDailyCap(after)).ok, true);
  });
});

test('Ask fails closed when the usage store cannot be read', async () => {
  const store: AskUsageStore = {
    async todayTotals() {
      throw new Error('neon down');
    },
    async record() {},
    async dailyTotalsSince() {
      return [];
    },
  };
  await runWithAskUsageStoreForTests(store, async () => {
    const blocked = await checkAskDailyCap(Date.parse('2026-12-30T15:00:00.000Z'));
    assert.equal(blocked.ok, false);
    if (!blocked.ok) assert.equal(blocked.reason, 'unavailable');
  });
});

test('the daily totals memo skips a second store read inside the window', async () => {
  let reads = 0;
  const inner = createMemoryAskUsageStore();
  const store: AskUsageStore = {
    async todayTotals(start, end) {
      reads += 1;
      return inner.todayTotals(start, end);
    },
    record: (row) => inner.record(row),
    dailyTotalsSince: (since) => inner.dailyTotalsSince(since),
  };
  await runWithAskUsageStoreForTests(store, async () => {
    const now = Date.parse('2026-12-30T15:00:00.000Z');
    assert.equal((await checkAskDailyCap(now)).ok, true);
    assert.equal((await checkAskDailyCap(now + 1_000)).ok, true);
    assert.equal(reads, 1);
    assert.equal((await checkAskDailyCap(now + ASK_DAILY_TOTALS_MEMO_MS)).ok, true);
    assert.equal(reads, 2);
  });
});

test('recording an answer stores tokens, estimated USD, model, and tool calls', async () => {
  const store = createMemoryAskUsageStore();
  await runWithAskUsageStoreForTests(store, async () => {
    const now = Date.parse('2026-12-30T15:00:00.000Z');
    await recordAskAnswer({
      inputTokens: 12,
      outputTokens: 24,
      toolCallCount: 3,
      model: ASK_MODEL,
      now,
    });
    assert.equal(store.rows.length, 1);
    const row = store.rows[0]!;
    assert.equal(row.inputTokens, 12);
    assert.equal(row.outputTokens, 24);
    assert.equal(row.toolCallCount, 3);
    assert.equal(row.model, ASK_MODEL);
    assert.equal(row.estimatedUsd, estimateAskSpendUsd(12, 24));
    assert.equal(row.createdAt.toISOString(), '2026-12-30T15:00:00.000Z');
    assert.deepEqual(Object.keys(row).sort(), [
      'createdAt',
      'estimatedUsd',
      'inputTokens',
      'model',
      'outputTokens',
      'toolCallCount',
    ]);
  });
});

test('the admin spend summary totals today, the last 7 days, and this month', async () => {
  const store = createMemoryAskUsageStore();
  await runWithAskUsageStoreForTests(store, async () => {
    await recordAskAnswer({
      inputTokens: 1_000_000,
      outputTokens: 0,
      toolCallCount: 0,
      now: Date.parse('2026-12-01T12:00:00.000Z'),
    });
    await recordAskAnswer({
      inputTokens: 0,
      outputTokens: 1_000_000,
      toolCallCount: 1,
      now: Date.parse('2026-12-28T12:00:00.000Z'),
    });
    await recordAskAnswer({
      inputTokens: 12,
      outputTokens: 24,
      toolCallCount: 2,
      now: Date.parse('2026-12-30T15:00:00.000Z'),
    });
    const summary = await loadAskSpendSummary(Date.parse('2026-12-30T18:00:00.000Z'));
    assert.equal(summary.today.requests, 1);
    assert.equal(summary.today.spendUsd, estimateAskSpendUsd(12, 24));
    assert.equal(summary.last7Days.requests, 2);
    assert.equal(summary.thisMonth.requests, 3);
    assert.equal(summary.requestCap, ASK_DAILY_REQUEST_CAP);
    assert.equal(summary.spendCapUsd, ASK_DAILY_SPEND_USD_CAP);
    assert.equal(utcDayBounds(Date.parse('2026-12-30T18:00:00.000Z')).day, '2026-12-30');
  });
});
