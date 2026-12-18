import assert from 'node:assert/strict';
import test from 'node:test';
import { weatherCredits, WEATHER_STATION_CREDITS } from '@/lib/mountain-weather/weather-credits';

test('every weather credit has a unique id and an https operator link', async () => {
  const { stations, webcams } = await weatherCredits();
  const ids = [...stations, ...webcams].map((row) => row.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const row of [...stations, ...webcams]) {
    assert.match(row.href, /^https:\/\//, row.id);
    assert.match(row.kind, /^(measured|manual)$/);
  }
});

test('station credits name an operator or relay, not resort telemetry we have not built', () => {
  const operators = WEATHER_STATION_CREDITS.map((r) => r.operator).join(' ');
  assert.doesNotMatch(operators, /\b(Jay Peak|Okemo|Stowe)\b/);
});