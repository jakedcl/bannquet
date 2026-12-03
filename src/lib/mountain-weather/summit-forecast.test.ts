import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import type { BaselineForecast } from '@/lib/mountain-weather/baseline-forecast';
import type { SourceResult } from '@/lib/mountain-weather/source-types';
import { summitForecastFromBaseline } from '@/lib/mountain-weather/summit-forecast';

const meta = { title: 'Mount Marcy', href: '/weather/new-york/adirondack-high-peaks/mount-marcy' };

function result(data: Partial<BaselineForecast> | null): SourceResult<BaselineForecast> {
  return {
    status: data ? 'ok' : 'error',
    data: data ? ({ hazards: [], ...data } as BaselineForecast) : null,
    issuedAt: null,
    validFrom: null,
    validTo: null,
    sourceUrl: 'https://api.weather.gov/points/44.11,-73.92',
  };
}

describe('summitForecastFromBaseline', () => {
  it('pairs a daytime high with the night low that follows, as NWS wrote them', () => {
    const row = summitForecastFromBaseline(
      result({
        forecastIssuedAt: '2026-12-03T14:12:00+00:00',
        forecastPeriods: [
          { name: 'Today', startTime: '2026-12-03T12:00:00-05:00', temperature: 24, isDaytime: true, windDirection: 'W', windSpeed: '20 to 30 mph', shortForecast: 'Snow Showers Likely' },
          { name: 'Tonight', startTime: '2026-12-03T18:00:00-05:00', temperature: 9, isDaytime: false },
        ],
        hazards: [{ id: 'a', event: 'Winter Weather Advisory', severity: 'Moderate' }],
      }),
      meta,
    );
    assert.equal(row.period, 'Today');
    assert.equal(row.high, 24);
    assert.equal(row.low, 9);
    assert.equal(row.wind, 'W 20 to 30 mph');
    assert.equal(row.phrase, 'Snow Showers Likely');
    assert.equal(row.issuedAt, '2026-12-03T14:12:00+00:00');
    assert.equal(row.alert, 'Winter Weather Advisory');
  });

  it('shows only a low when the forecast starts at night', () => {
    const row = summitForecastFromBaseline(
      result({
        forecastPeriods: [
          { name: 'Tonight', startTime: '2026-12-03T18:00:00-05:00', temperature: 11, isDaytime: false, windSpeed: '35 mph', windDirection: 'NW', windGust: '55 mph' },
          { name: 'Friday', startTime: '2026-12-04T06:00:00-05:00', temperature: 20, isDaytime: true },
        ],
      }),
      meta,
    );
    assert.equal(row.high, null);
    assert.equal(row.low, 11);
    assert.equal(row.wind, 'NW 35 mph, gusts 55 mph');
    assert.equal(row.issuedAt, null);
  });

  it('returns a blank row when the forecast did not load', () => {
    const row = summitForecastFromBaseline(result(null), meta);
    assert.equal(row.title, 'Mount Marcy');
    assert.equal(row.high, null);
    assert.equal(row.low, null);
    assert.equal(row.phrase, null);
  });
});
