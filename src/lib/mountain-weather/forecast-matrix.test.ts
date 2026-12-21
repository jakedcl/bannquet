import assert from 'node:assert/strict';
import test from 'node:test';
import {
  build48hrColumns,
  build6DayColumns,
  buildUnifiedTimelineColumns,
  chillTier,
  dayPartEt,
  etDateKey,
  moonEventsForDay,
  shortConditionLabel,
  sunEventsForDay,
  tempTier,
  windSpeedTier,
} from '@/lib/mountain-weather/forecast-matrix';
import type { PlaceSkyData } from '@/lib/mountain-weather/sky-types';
import type { ForecastSnippet } from '@/types/weather';

test('AM / PM / Night bucketing in Eastern time', () => {
  assert.equal(dayPartEt('2026-12-21T11:00:00-05:00'), 'am');
  assert.equal(dayPartEt('2026-12-21T14:00:00-05:00'), 'pm');
  assert.equal(dayPartEt('2026-12-21T20:00:00-05:00'), 'night');
  assert.equal(dayPartEt('2026-12-21T03:00:00-05:00'), 'night');
});

test('48hr columns skip past hours and use ~3hr steps', () => {
  const periods: ForecastSnippet[] = [
    { name: 'Past', startTime: '2026-12-21T04:00:00-05:00', temperature: 10 },
    { name: 'Now', startTime: '2026-12-21T09:00:00-05:00', temperature: 20 },
    { name: '+3', startTime: '2026-12-21T12:00:00-05:00', temperature: 25 },
    { name: '+6', startTime: '2026-12-21T15:00:00-05:00', temperature: 28 },
  ];
  const now = Date.parse('2026-12-21T08:30:00-05:00');
  const cols = build48hrColumns(periods, now);
  assert.equal(cols.length, 3);
  assert.ok(!cols.some((c) => c.key.includes('T04:00')));
  assert.ok(cols[0].key.includes('T09:00'));
});

test('6-day columns group three parts per day', () => {
  const periods: ForecastSnippet[] = Array.from({ length: 48 }, (_, i) => ({
    name: `H${i}`,
    startTime: new Date(Date.parse('2026-12-21T06:00:00-05:00') + i * 3600_000).toISOString(),
    temperature: 32,
  }));
  const cols = build6DayColumns(periods, Date.parse('2026-12-21T08:00:00-05:00'), 3);
  assert.equal(cols.length, 9);
  assert.deepEqual(cols.slice(0, 3).map((c) => c.part), ['am', 'pm', 'night']);
});

test('wind, temp and chill color tiers', () => {
  assert.equal(windSpeedTier(10), 'calm');
  assert.equal(windSpeedTier(25), 'moderate');
  assert.equal(windSpeedTier(45), 'strong');
  assert.equal(windSpeedTier(70), 'severe');
  assert.equal(tempTier(5), 'polar');
  assert.equal(tempTier(20), 'freeze');
  assert.equal(tempTier(40), 'cool');
  assert.equal(tempTier(60), 'mild');
  assert.equal(chillTier(-20), 'extreme');
  assert.equal(chillTier(0), 'cold');
});

test('short condition labels trim NWS phrases', () => {
  assert.equal(shortConditionLabel('Chance Rain Showers'), 'Rain shwrs');
});

test('unified timeline uses 3-hour columns for first two days then day parts', () => {
  const periods: ForecastSnippet[] = Array.from({ length: 8 * 24 }, (_, i) => ({
    name: `H${i}`,
    startTime: new Date(Date.parse('2026-12-21T06:00:00-05:00') + i * 3600_000).toISOString(),
    temperature: 32,
  }));
  const now = Date.parse('2026-12-21T10:00:00-05:00');
  const cols = buildUnifiedTimelineColumns(periods, now, 6);
  const day0 = etDateKey(periods[4].startTime);
  const day1 = etDateKey(periods[4 + 24].startTime);
  const day0Cols = cols.filter((c) => c.dayKey === day0);
  const day1Cols = cols.filter((c) => c.dayKey === day1);
  assert.ok(day0Cols.every((c) => c.granularity === '3hr'));
  assert.ok(day1Cols.every((c) => c.granularity === '3hr'));
  const dayPartCols = cols.filter((c) => c.granularity === 'daypart');
  assert.ok(dayPartCols.length >= 3);
  assert.equal(dayPartCols[0].granularityBoundary, true);
  assert.ok(!day0Cols.some((c) => c.granularityBoundary));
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