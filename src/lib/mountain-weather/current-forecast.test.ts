import assert from 'node:assert/strict';
import test from 'node:test';
import type { BaselineForecast } from '@/lib/mountain-weather/baseline-forecast';
import { forecastForHour } from '@/lib/mountain-weather/current-forecast';
import type { ForecastSpans } from '@/types/weather';

const T0 = Date.parse('2026-12-27T18:00:00-05:00');
const hour = (i: number, temperature: number, windSpeed: string) => ({
  name: '', startTime: new Date(T0 + i * 3_600_000).toISOString(), temperature, windSpeed, windDirection: 'NW', shortForecast: `Sky ${i}`, precipChance: i * 10,
});
const spans: ForecastSpans = {
  snowIn: [], waterIn: [], skyCoverPct: [[T0, 2, 40], [T0 + 7_200_000, 4, 90]], ceilingFt: [],
  gustMph: [[T0, 2, 30], [T0 + 7_200_000, 4, 55]], windChillF: [[T0, 6, -5]], heatIndexF: [], apparentF: [[T0, 2, 1], [T0 + 7_200_000, 4, -8.4]], humidityPct: [],
};
const saved = {
  temperature: 20, feelsLike: 1, windGust: 30, windSpeed: '10 mph', conditions: ['Sky 0'], timestamp: hour(0, 20, '10 mph').startTime,
  hourlyForecast: [hour(0, 20, '10 mph'), hour(1, 18, '15 mph'), hour(2, 12, '25 mph')], forecastSpans: spans, visibility: 5,
  gridExtras: { dewpoint: [{ validTime: new Date(T0).toISOString(), value: 9, label: '' }, { validTime: new Date(T0 + 7_200_000).toISOString(), value: 4, label: '' }, { validTime: new Date(T0 + 9e6 * 2).toISOString(), value: 2, label: '' }] },
} as unknown as BaselineForecast;

test('a copy saved two hours ago shows this hour, not the hour it was saved', () => {
  const now = forecastForHour(saved, T0 + 2.5 * 3_600_000);
  assert.equal(now.temperature, 12);
  assert.equal(now.windSpeed, '25 mph');
  assert.equal(now.windGust, 55);
  assert.equal(now.feelsLike, -8);
  assert.equal(now.skyCover, 90);
  assert.equal(now.dewpoint, 4);
  assert.deepEqual(now.conditions, ['Sky 2']);
  assert.equal(now.visibility, null);
});

test('the same hour, or an hour the copy does not cover, is left alone', () => {
  assert.equal(forecastForHour(saved, T0 + 60_000), saved);
  assert.equal(forecastForHour(saved, T0 + 48 * 3_600_000), saved);
});
