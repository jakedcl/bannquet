import assert from 'node:assert/strict';
import test from 'node:test';
import type { MeasuredStation } from '@/lib/mountain-weather/measured-conditions';
import {
  storedReadingMaxAgeMinutes,
  fillFromStore,
  isNewerReading,
  newSaveMemory,
  readingsToStore,
  rememberSaved,
  rowsDueForSave,
  SAVE_EVERY_MINUTES_PER_SOURCE,
  storedReadingLine,
  storedToMeasured,
  type StoredReadingRow,
} from '@/lib/mountain-weather/station-store-merge';
import { extremeStatsFromStations, type ExtremeStation } from '@/lib/weather-extremes';

const NOW = Date.parse('2026-12-03T18:00:00Z');
const minutesAgo = (m: number) => new Date(NOW - m * 60_000).toISOString();

function station(overrides: Partial<MeasuredStation> = {}): MeasuredStation {
  return {
    source: 'MWO',
    sourceUrl: 'https://example.com/mwo',
    stationId: 'MWO-SUMMIT',
    name: 'Mount Washington',
    tag: 'Summit',
    state: 'NH',
    elevationFt: 6288,
    observedAt: minutesAgo(10),
    ageMinutes: 10,
    stale: false,
    temperature: 12,
    windChill: -10,
    windSpeed: 60,
    windGust: 75,
    columns: { humidity: 90 },
    ...overrides,
  };
}

function row(observedMinutesAgo: number, overrides: Partial<MeasuredStation> = {}): StoredReadingRow {
  const [stored] = readingsToStore([station({ observedAt: minutesAgo(observedMinutesAgo), ...overrides })]);
  return stored;
}

test('only fresh, dated, live readings are saved', () => {
  const rows = readingsToStore([
    station({ stationId: 'A' }),
    station({ stationId: 'B', stale: true }),
    station({ stationId: 'C', undated: true, observedAt: null }),
    station({ stationId: 'D', observer: true, source: 'OBSERVER' }),
    station({ stationId: 'E', fromStore: true, stale: true }),
    station({ stationId: 'F', observedAt: 'not a time' }),
  ]);
  assert.deepEqual(rows.map((r) => r.stationId), ['A']);
  // The station's own time is saved, and nothing worked out at load time (age, stale) goes into the row.
  assert.equal(rows[0].observedAt, minutesAgo(10));
  assert.equal('ageMinutes' in rows[0].reading, false);
  assert.equal('stale' in rows[0].reading, false);
  assert.equal(rows[0].reading.source, 'MWO');
  assert.equal(rows[0].reading.windGust, 75);
});

test('a saved row is only replaced by a strictly newer station time', () => {
  assert.equal(isNewerReading(null, minutesAgo(5)), true);
  assert.equal(isNewerReading(minutesAgo(10), minutesAgo(5)), true);
  assert.equal(isNewerReading(minutesAgo(5), minutesAgo(5)), false);
  assert.equal(isNewerReading(minutesAgo(5), minutesAgo(10)), false);
  assert.equal(isNewerReading(minutesAgo(5), 'garbage'), false);
});

test('a saved reading comes back stale, marked, with its real age and source', () => {
  const back = storedToMeasured(row(180), 'source did not answer', NOW);
  assert.ok(back);
  assert.equal(back.stale, true);
  assert.equal(back.fromStore, true);
  assert.equal(back.fromStoreReason, 'source did not answer');
  assert.equal(back.ageMinutes, 180);
  assert.equal(back.observedAt, minutesAgo(180));
  assert.equal(back.source, 'MWO');
  assert.equal(back.temperature, 12);
});

test('a saved reading past the cap, or dated in the future, is not shown', () => {
  const cap = storedReadingMaxAgeMinutes('MWO');
  assert.equal(cap, 6 * 60);
  assert.equal(storedToMeasured(row(cap + 1), 'station not reporting', NOW), null);
  assert.ok(storedToMeasured(row(cap), 'station not reporting', NOW));
  assert.equal(storedToMeasured(row(-30), 'station not reporting', NOW), null);
});

test('fill only covers stations that are not already shown, once each, from the newest row', () => {
  const rows = [
    row(300, { stationId: 'X', temperature: 1 }),
    row(60, { stationId: 'X', temperature: 2, source: 'NWS' }),
    row(30, { stationId: 'LIVE' }),
    row(30, { stationId: 'NOT-WANTED' }),
  ];
  const filled = fillFromStore(
    [
      { stationId: 'X', name: 'X', reason: 'source did not answer' },
      { stationId: 'X', name: 'X', reason: 'source did not answer' },
      { stationId: 'LIVE', name: 'Live', reason: 'station not reporting' },
      { stationId: 'NONE', name: 'None', reason: 'station not reporting' },
    ],
    rows,
    new Set(['LIVE']),
    NOW,
  );
  assert.deepEqual(filled.map((s) => s.stationId), ['X']);
  assert.equal(filled[0].temperature, 2);
  assert.equal(filled[0].ageMinutes, 60);
});

test('no database rows means nothing changes', () => {
  assert.deepEqual(fillFromStore([{ stationId: 'X', name: 'X', reason: 'source did not answer' }], [], new Set(), NOW), []);
});

test('saved readings never reach the headline numbers', () => {
  const back = storedToMeasured(row(20, { stationId: 'SAVED', windSpeed: 150, temperature: 99 }), 'source did not answer', NOW)!;
  const live: ExtremeStation = { ...station({ stationId: 'LIVE', windSpeed: 10, windGust: null, temperature: 30 }) };
  const stats = extremeStatsFromStations([back as ExtremeStation, live]);
  assert.ok(stats.length > 0);
  for (const stat of stats) assert.notEqual(stat.stationId, 'SAVED');
  // Even when the saved reading is all there is, it does not make a headline.
  assert.deepEqual(extremeStatsFromStations([back as ExtremeStation]), []);
});

test('each source is written at most once per hour on an instance, and only changed stations', () => {
  const memory = newSaveMemory();
  const first = [row(10, { stationId: 'A' }), row(10, { stationId: 'B' }), row(10, { stationId: 'N', source: 'NWS' })];
  assert.equal(rowsDueForSave(first, memory, NOW).length, 3);
  rememberSaved(first, memory, NOW);

  // Five minutes later (the next cached refresh) with newer readings: inside the hour window, nothing is written.
  const later = [row(2, { stationId: 'A' }), row(2, { stationId: 'N', source: 'NWS' })];
  assert.deepEqual(rowsDueForSave(later, memory, NOW + 5 * 60_000), []);

  // After an hour: only stations whose reading changed are written (B is unchanged).
  const at30 = NOW + SAVE_EVERY_MINUTES_PER_SOURCE * 60_000;
  const due = rowsDueForSave([...later, first[1]], memory, at30);
  assert.deepEqual(due.map((r) => r.stationId).sort(), ['A', 'N']);

  // Nothing changed at all: no rows, so no database call.
  rememberSaved(due, memory, at30);
  assert.deepEqual(rowsDueForSave([...due, first[1]], memory, at30 + 60 * 60_000), []);
});

test('the label says it is a saved reading, its age and why', () => {
  assert.equal(storedReadingLine('3 h 5 min', 'source did not answer'), 'Last saved reading · 3 h 5 min ago · source did not answer');
  assert.equal(storedReadingLine('40 min', undefined), 'Last saved reading · 40 min ago · not live');
});
