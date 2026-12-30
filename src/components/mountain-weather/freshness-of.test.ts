import assert from 'node:assert/strict';
import test from 'node:test';
import { forecastFreshnessOf, freshnessOf } from '@/components/mountain-weather/kit';

test('a forecast issued eight hours ago stays aging when its stale line is 12 hours', () => {
  const now = Date.parse('2026-12-30T16:00:00Z');
  const issued = '2026-12-30T08:00:00Z';
  assert.equal(freshnessOf(issued, now).level, 'stale');
  assert.equal(forecastFreshnessOf(issued, now).level, 'aging');
});

test('an offset observation time is aged from that instant', () => {
  const now = Date.parse('2026-12-30T11:40:00Z');
  const reading = freshnessOf('2026-12-30T06:20:00.000-05:00', now);
  assert.equal(reading.level, 'fresh');
  assert.equal(reading.ago, '20 min ago');
});
