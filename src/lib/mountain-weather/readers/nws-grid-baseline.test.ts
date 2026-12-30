import assert from 'node:assert/strict';
import test from 'node:test';
import type { BaselineForecast } from '@/lib/mountain-weather/baseline-forecast';
import { withForecastIssuance } from '@/lib/mountain-weather/readers/nws-grid-baseline';
import type { SourceResult } from '@/lib/mountain-weather/source-types';

function saved(issuedAt: string, forecastIssuedAt: string | null, status: SourceResult<BaselineForecast>['status'] = 'ok'): SourceResult<BaselineForecast> {
  return {
    status,
    data: { forecastIssuedAt, timestamp: issuedAt } as BaselineForecast,
    issuedAt,
    validFrom: null,
    validTo: null,
    sourceUrl: 'https://example.test/forecast',
  };
}

test('a saved forecast is aged from NWS updateTime, not the hourly period start', () => {
  const now = Date.parse('2026-12-30T12:38:00Z');
  // Period start 10:00 UTC is almost 3 hours old. The forecast itself was issued at 11:02 UTC.
  const result = withForecastIssuance(saved('2026-12-30T10:00:00.000Z', '2026-12-30T11:02:34+00:00', 'stale'), now);
  assert.equal(result.issuedAt, '2026-12-30T11:02:34+00:00');
  assert.equal(result.status, 'ok');
});

test('a forecast issued more than 12 hours ago is stale', () => {
  const now = Date.parse('2026-12-30T12:38:00Z');
  const result = withForecastIssuance(saved('2026-12-30T07:00:00-05:00', '2026-12-29T23:00:00Z'), now);
  assert.equal(result.status, 'stale');
});

test('without an issuance time the saved issued time is kept', () => {
  const now = Date.parse('2026-12-30T12:38:00Z');
  const result = withForecastIssuance(saved('2026-12-30T11:00:00Z', null), now);
  assert.equal(result.issuedAt, '2026-12-30T11:00:00Z');
  assert.equal(result.status, 'ok');
});
