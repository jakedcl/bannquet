import assert from 'node:assert/strict';
import test from 'node:test';
import { freshnessFromIssued, mergeFreshness } from '@/lib/mountain-weather/freshness';

test('freshness marks old issuances stale when past twice the expected cadence', () => {
  const issued = new Date(Date.now() - 8 * 60 * 60 * 1000).toISOString();
  assert.equal(freshnessFromIssued(issued, 3), 'stale');
});

test('freshness stays ok inside twice the expected cadence', () => {
  const issued = new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString();
  assert.equal(freshnessFromIssued(issued, 3), 'ok');
});

test('an offset timestamp is aged from that instant, not from the local clock face', () => {
  const now = Date.parse('2026-12-30T11:40:00Z');
  // 05:15 Eastern is 10:15 UTC, 85 minutes earlier. A 3-hour window stays ok.
  assert.equal(freshnessFromIssued('2026-12-30T05:15:00.000-05:00', 1.5, now), 'ok');
  // The same clock face read as UTC would look 6 hours old and wrongly stale.
  assert.equal(freshnessFromIssued('2026-12-30T05:15:00.000Z', 1.5, now), 'stale');
});

test('an NWS grid forecast issued five hours ago is still current', () => {
  const now = Date.parse('2026-12-30T11:40:00Z');
  assert.equal(freshnessFromIssued('2026-12-30T06:36:02Z', 6, now), 'ok');
  assert.equal(freshnessFromIssued('2026-12-29T20:00:00Z', 6, now), 'stale');
});

test('mergeFreshness upgrades ok to stale without dropping data', () => {
  const merged = mergeFreshness('stale', { status: 'ok', data: { x: 1 } });
  assert.equal(merged.status, 'stale');
  assert.deepEqual(merged.data, { x: 1 });
});
