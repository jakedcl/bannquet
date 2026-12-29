import assert from 'node:assert/strict';
import test from 'node:test';
import { ASK_DAILY_REQUEST_CAP, ASK_DAILY_SPEND_USD_CAP, ASK_PER_IP_PER_MINUTE } from '@/lib/ask/config';
import {
  askDailyUsage,
  checkAskDailyCap,
  recordAskRequest,
  recordAskSpend,
  resetAskRateLimit,
  takeAskToken,
} from '@/lib/ask/rate-limit';

test('the 11th Ask request in a minute from one IP is refused', () => {
  resetAskRateLimit();
  const now = Date.now();
  for (let i = 0; i < ASK_PER_IP_PER_MINUTE; i += 1) {
    assert.equal(takeAskToken('203.0.113.40', now).ok, true);
  }
  const blocked = takeAskToken('203.0.113.40', now);
  assert.equal(blocked.ok, false);
  if (!blocked.ok) assert.ok(blocked.retryAfterSec >= 1);
  assert.equal(takeAskToken('203.0.113.41', now).ok, true);
});

test('the daily request cap refuses the next Ask call', () => {
  resetAskRateLimit();
  const now = Date.now();
  for (let i = 0; i < ASK_DAILY_REQUEST_CAP; i += 1) {
    assert.equal(checkAskDailyCap(now).ok, true);
    recordAskRequest(now);
  }
  const blocked = checkAskDailyCap(now);
  assert.equal(blocked.ok, false);
  if (!blocked.ok) assert.equal(blocked.reason, 'requests');
  assert.equal(askDailyUsage().requests, ASK_DAILY_REQUEST_CAP);
});

test('the daily spend cap refuses Ask after the dollar limit', () => {
  resetAskRateLimit();
  const now = Date.now();
  recordAskSpend(0, (ASK_DAILY_SPEND_USD_CAP / 0.5) * 1_000_000, now);
  const blocked = checkAskDailyCap(now);
  assert.equal(blocked.ok, false);
  if (!blocked.ok) assert.equal(blocked.reason, 'spend');
});
