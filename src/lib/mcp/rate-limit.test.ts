import assert from 'node:assert/strict';
import test from 'node:test';
import { resetMcpRateLimit, takeMcpToken } from '@/lib/mcp/rate-limit';

test('the 61st request in a minute from one IP is refused', () => {
  resetMcpRateLimit();
  const now = Date.now();
  for (let i = 0; i < 60; i += 1) {
    assert.equal(takeMcpToken('203.0.113.9', now).ok, true);
  }
  const blocked = takeMcpToken('203.0.113.9', now);
  assert.equal(blocked.ok, false);
  if (!blocked.ok) assert.ok(blocked.retryAfterSec >= 1);
  assert.equal(takeMcpToken('203.0.113.10', now).ok, true);
});
