import assert from 'node:assert/strict';
import test from 'node:test';
import { ASK_PER_IP_PER_MINUTE } from '@/lib/ask/config';
import { resetAskRateLimit, takeAskToken } from '@/lib/ask/rate-limit';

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
