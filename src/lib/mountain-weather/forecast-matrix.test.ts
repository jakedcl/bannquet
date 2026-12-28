import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildForecastColumns,
  buildMatrixCells,
  dayPartEt,
  forecastDayKey,
  heatBand,
  moonEventsForDay,
  shortConditionLabel,
  sunEventsForDay,
  windSpeedTier,
} from '@/lib/mountain-weather/forecast-matrix';
import type { PlaceSkyData } from '@/lib/mountain-weather/sky-types';
import type { ForecastSnippet, ForecastSpans } from '@/types/weather';

const H = 3_600_000;
const T0 = Date.parse('2026-12-27T15:00:00-05:00');
const hours = (from: number, count: number, temp = (i: number) => 30 - (i % 24)): ForecastSnippet[] =>
  Array.from({ length: count }, (_, i) => ({
    name: '',
    startTime: new Date(from + i * H).toISOString(),
    temperature: temp(i),
    windSpeed: `${i % 10} mph`,
    precipChance: 0,
    shortForecast: 'Cloudy',
  }));
const noSpans: ForecastSpans = {
  snowIn: [], waterIn: [], skyCoverPct: [], ceilingFt: [], gustMph: [], windChillF: [], heatIndexF: [], apparentF: [], humidityPct: [],
};

test('AM / PM / Night bucketing in Eastern time', () => {
  assert.equal(dayPartEt('2026-12-21T11:00:00-05:00'), 'am');
  assert.equal(dayPartEt('2026-12-21T14:00:00-05:00'), 'pm');
  assert.equal(dayPartEt('2026-12-21T20:00:00-05:00'), 'night');
  assert.equal(dayPartEt('2026-12-22T00:00:00-05:00'), 'night');
});

test('a night belongs to the day it starts on', () => {
  assert.equal(forecastDayKey('2026-12-21T20:00:00-05:00'), '2026-12-21');
  assert.equal(forecastDayKey('2026-12-22T00:00:00-05:00'), '2026-12-21');
  assert.equal(forecastDayKey('2026-12-22T05:00:00-05:00'), '2026-12-21');
  assert.equal(forecastDayKey('2026-12-22T06:00:00-05:00'), '2026-12-22');
});

test('every day is AM / PM / Night, starting now, without a cut-short last column', () => {
  const cols = buildForecastColumns(hours(T0, 156), T0 + 20 * 60_000);
  assert.deepEqual(cols.slice(0, 5).map((c) => c.key), [
    '2026-12-27-pm', '2026-12-27-night', '2026-12-28-am', '2026-12-28-pm', '2026-12-28-night',
  ]);
  // 156 hours from Sunday 3 PM end Sunday 3 AM, partway through Saturday night.
  assert.equal(cols[cols.length - 1].key, '2027-01-02-pm');
  assert.equal(cols[0].weekday, 'Sunday');
  assert.equal(cols[0].dayOfMonth, '27');
});

test('a 6-hour snow total is counted once, and no NWS amount stays empty', () => {
  const periods = hours(T0, 72);
  const cols = buildForecastColumns(periods, T0);
  const at = (iso: string) => Date.parse(iso);
  const cells = buildMatrixCells(cols, periods, {
    ...noSpans,
    snowIn: [
      [at('2026-12-28T12:00:00Z'), 6, 0.3],
      [at('2026-12-28T18:00:00Z'), 6, 2.5],
      [at('2026-12-29T00:00:00Z'), 6, 7.2],
      [at('2026-12-29T06:00:00Z'), 6, 3.3],
    ],
  });
  const snow = Object.fromEntries(cols.map((c, i) => [c.key, cells[i].snowIn]));
  assert.equal(snow['2026-12-28-am'], 0.3);
  assert.equal(snow['2026-12-28-pm'], 2.5);
  assert.equal(snow['2026-12-28-night'], 10.5);
  assert.equal(snow['2026-12-29-am'], null);
});

test('model amounts fill only the time after the NWS amounts end', () => {
  const periods = hours(T0, 72);
  const cols = buildForecastColumns(periods, T0);
  const at = (iso: string) => Date.parse(iso);
  const cells = buildMatrixCells(
    cols,
    periods,
    { ...noSpans, snowIn: [[at('2026-12-28T18:00:00-05:00'), 6, 2]], waterIn: [] },
    T0,
    {
      runAt: '2026-12-27T18:00:00Z',
      snowIn: [
        [at('2026-12-28T18:00:00-05:00'), 6, 9],
        [at('2026-12-29T00:00:00-05:00'), 6, 1],
        [at('2026-12-29T06:00:00-05:00'), 6, 0.5],
      ],
      waterIn: [],
    },
  );
  const cell = (key: string) => cells[cols.findIndex((c) => c.key === key)];
  assert.equal(cell('2026-12-28-pm').snowIn, null);
  // Half NWS, half model: the whole night is counted, and marked as model.
  assert.equal(cell('2026-12-28-night').snowIn, 3);
  assert.equal(cell('2026-12-28-night').snowFromModel, true);
  assert.equal(cell('2026-12-29-am').snowIn, 0.5);
  assert.equal(cell('2026-12-29-am').snowFromModel, true);
  assert.equal(cell('2026-12-29-pm').snowIn, null);
  assert.equal(cell('2026-12-29-am').waterFromModel, false);
});

test('max, min, gust and feels come from the hours in the column', () => {
  const periods = hours(T0, 72);
  const cols = buildForecastColumns(periods, T0);
  const [first, night] = buildMatrixCells(cols, periods, {
    ...noSpans,
    gustMph: [[T0, 2, 12], [T0 + 2 * H, 6, 38]],
    windChillF: [[T0, 24, -4]],
  });
  assert.deepEqual([first.maxF, first.minF], [30, 28]);
  assert.deepEqual([night.maxF, night.minF], [27, 16]);
  assert.equal(first.gustMph, 38);
  assert.equal(first.feelsF, -4);
});

test('wind and heat color bands', () => {
  assert.equal(windSpeedTier(10), 'calm');
  assert.equal(windSpeedTier(25), 'moderate');
  assert.equal(windSpeedTier(45), 'strong');
  assert.equal(windSpeedTier(70), 'severe');
  assert.equal(heatBand(33), 'chilly');
  assert.equal(heatBand(32), 'freeze');
  assert.equal(heatBand(0), 'frigid');
  assert.equal(heatBand(-1), 'bitter');
  assert.equal(heatBand(-30), 'extreme');
  assert.equal(heatBand(null), null);
});

test('short condition labels trim NWS phrases', () => {
  assert.equal(shortConditionLabel('Chance Rain Showers'), 'Rain shwrs');
});

test('moonEventsForDay exposes rise, set, and phase for matrix row', () => {
  const sky: PlaceSkyData = {
    coords: { lat: 44, lon: -71 },
    days: [
      {
        dateEt: '2026-12-21',
        dayOfWeek: 'Sun',
        year: 2026,
        month: 12,
        day: 21,
        tzLabel: 'EST',
        isDst: false,
        label: null,
        curphase: 'Waning Gibbous',
        fracillum: '92%',
        closestPhase: null,
        sunEvents: [
          { phen: 'Rise', time: '07:18', display: '07:18', marker: null },
          { phen: 'Set', time: '16:09', display: '16:09', marker: null },
        ],
        moonEvents: [
          { phen: 'Rise', time: '18:40', display: '18:40', marker: null },
          { phen: 'Set', time: '09:05', display: '09:05', marker: null },
        ],
        dayLength: '8h',
        sourceUrl: 'https://example.com',
      },
    ],
    bundle: {
      status: 'ok',
      data: null,
      issuedAt: null,
      validFrom: null,
      validTo: null,
      sourceUrl: 'https://example.com',
    },
    horizonNote: '',
    apiNote: '',
  };
  assert.deepEqual(sunEventsForDay(sky, '2026-12-21'), { sunrise: '07:18', sunset: '16:09' });
  assert.deepEqual(moonEventsForDay(sky, '2026-12-21'), {
    moonrise: '18:40',
    moonset: '09:05',
    phase: 'Waning Gibbous (92%)',
  });
});