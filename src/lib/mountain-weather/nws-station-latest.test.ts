import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { parseNwsStationLatest, parseNwsStationRecent } from '@/lib/mountain-weather/parse/nws-station-latest';
import { stationMeasuredScalars } from '@/lib/mountain-weather/station-scalars';
import { formatStationFieldDisplay, stationHasReadableMeasurements } from '@/lib/mountain-weather/parse/nws-station-units';

const FIX = path.resolve(process.cwd(), 'src/lib/mountain-weather/fixtures');

test('JSON-LD station latest (no properties wrapper) parses KSLK', () => {
  const json = readFileSync(path.join(FIX, 'kslk-latest-ld.json'), 'utf8');
  const parsed = parseNwsStationLatest(json);
  assert.equal(parsed.stationId, 'KSLK');
  assert.ok(stationHasReadableMeasurements(parsed.fields));
  const vis = parsed.fields.find((f) => f.key === 'visibility');
  assert.ok(vis?.value !== null);
  assert.match(formatStationFieldDisplay(vis!), /mi$/);
});

test('GeoJSON station latest (MMNV1 fixture) still parses', () => {
  const json = readFileSync(path.join(FIX, 'mansfield-mmnv1-latest.json'), 'utf8');
  const parsed = parseNwsStationLatest(json);
  assert.equal(parsed.stationId, 'MMNV1');
});
test('recent observations fill fields the newest KMWN report lacks, with their own time', () => {
  const json = readFileSync(path.join(FIX, 'kmwn-observations.json'), 'utf8');
  const parsed = parseNwsStationRecent(json, Date.parse('2026-11-20T00:10:00Z'));
  assert.equal(parsed.stationId, 'KMWN');
  assert.equal(parsed.timestamp, '2026-11-19T23:56:00+00:00');
  const temp = parsed.fields.find((f) => f.key === 'temperature');
  assert.equal(temp?.value, 1);
  // Every field carries the time of the report it came from, the newest report's fields included.
  assert.equal(temp?.observedAt, '2026-11-19T23:56:00+00:00');
  const wind = parsed.fields.find((f) => f.key === 'windSpeed');
  // The newest METAR is `28041KT`; use that instead of backfilling the older structured 66.6 km/h.
  assert.equal(Math.round((wind?.value as number) * 0.621371), 47);
  assert.equal(wind?.observedAt, '2026-11-19T23:56:00+00:00');
  assert.equal(parsed.fields.find((f) => f.key === 'windDirection')?.value, 280);
});

const MMNV1 = readFileSync(path.join(FIX, 'mmnv1-observations-2026-12-03.json'), 'utf8');

test('a backfilled field older than the NWS stale cutoff is not filled in (the 208 mph gust, 2.5 h old)', () => {
  // 20:35Z: the 16:05Z report with the 334 km/h gust is 4.5 h old, and the 14:05Z calm wind 6.5 h old.
  const parsed = parseNwsStationRecent(MMNV1, Date.parse('2026-12-03T20:35:00Z'));
  assert.equal(parsed.timestamp, '2026-12-03T18:05:00+00:00');
  assert.equal(parsed.fields.find((f) => f.key === 'windGust')?.value, null);
  assert.equal(parsed.fields.find((f) => f.key === 'windSpeed')?.value, null);
  // At 18:11Z the gust report is 126 min old: still past the 90 minute cutoff, so still not filled in.
  const sixMinAfter = parseNwsStationRecent(MMNV1, Date.parse('2026-12-03T18:11:00Z'));
  assert.equal(sixMinAfter.fields.find((f) => f.key === 'windGust')?.value, null);
});

test('a backfilled field inside the cutoff keeps its own time, and so does the QC code it came with', () => {
  const parsed = parseNwsStationRecent(MMNV1, Date.parse('2026-12-03T17:15:00Z'));
  const gust = parsed.fields.find((f) => f.key === 'windGust');
  assert.equal(gust?.value, 334.224);
  assert.equal(gust?.qualityControl, 'C');
  assert.equal(gust?.observedAt, '2026-12-03T16:05:00+00:00');
});

test('an implausible backfilled gust is dropped and does not date the row', () => {
  const parsed = parseNwsStationRecent(MMNV1, Date.parse('2026-12-03T17:15:00Z'));
  const s = stationMeasuredScalars(parsed, Date.parse('2026-12-03T17:15:00Z'));
  // The 334 km/h (208 mph) gust is a bad spike with no sustained wind, so it is missing, not shown.
  assert.equal(s.gustMph, null);
  assert.equal(s.fieldObservedAt.windGust, undefined);
  // With nothing usable, the row keeps the newest report's time, not the spike's 16:05Z.
  assert.equal(s.observedAt, '2026-12-03T18:05:00+00:00');
});

test('NWS quality control X, Q and B mark a value unverified; C (a pass) does not', () => {
  const doc = (qc: string) =>
    JSON.stringify({
      properties: {
        timestamp: '2026-12-03T18:00:00+00:00',
        stationId: 'K1',
        windGust: { unitCode: 'wmoUnit:km_h-1', value: 80, qualityControl: qc },
      },
    });
  for (const qc of ['X', 'Q', 'B']) {
    const field = parseNwsStationLatest(doc(qc)).fields.find((f) => f.key === 'windGust');
    assert.equal(field?.qcSuspect, true, qc);
    assert.equal(field?.value, 80, 'the value itself is kept');
  }
  for (const qc of ['C', 'S', 'V', 'Z', 'G']) {
    assert.equal(parseNwsStationLatest(doc(qc)).fields.find((f) => f.key === 'windGust')?.qcSuspect, undefined, qc);
  }
  const s = stationMeasuredScalars(parseNwsStationLatest(doc('X')), Date.parse('2026-12-03T18:05:00Z'));
  assert.deepEqual(s.unverified, ['windGust']);
});
