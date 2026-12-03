import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import {
  latestSnwd,
  nohrscIdsReplacedByScan,
  nrcsScanStations,
  scanQueryUrl,
  scanTimeToIso,
  type AwdbRow,
} from '@/lib/mountain-weather/readers/nrcs-scan';
import { measuredFromScanRow } from '@/lib/mountain-weather/snow-depth-readings';
import { observationAgeMinutes } from '@/lib/mountain-weather/station-scalars';
import { snowDepthStationConfigs } from '@/lib/mountain-weather/snow-depth-stations';

test('SCAN Mansfield replaces NOHRSC MMSV1 duplicate', () => {
  const dupes = nohrscIdsReplacedByScan();
  assert.ok(dupes.has('MMSV1'));
});

const FIX = path.resolve(process.cwd(), 'src/lib/mountain-weather/fixtures/nrcs-scan-snwd.json');

test('the request runs through tomorrow, so the current day is included (a bare endDate stopped at local midnight)', () => {
  const url = new URL(scanQueryUrl(new Date('2026-12-03T19:14:00Z')));
  assert.equal(url.searchParams.get('beginDate'), '2026-11-30');
  assert.equal(url.searchParams.get('endDate'), '2026-12-04');
  assert.equal(url.searchParams.get('duration'), 'HOURLY');
});

test('SCAN local standard time (-05:00 all year) becomes the right UTC instant', () => {
  assert.equal(scanTimeToIso('2026-12-03 13:00'), '2026-12-03T18:00:00.000Z');
  // Summer too: the data time zone has no daylight saving.
  assert.equal(scanTimeToIso('2026-07-01 13:00'), '2026-07-01T18:00:00.000Z');
  assert.equal(scanTimeToIso(undefined), null);
  assert.equal(scanTimeToIso('garbage'), null);
});

test('a live-response fixture: both SCAN stations give a depth with an age of about an hour at 14:14 EST', () => {
  const rows = JSON.parse(readFileSync(FIX, 'utf8')) as AwdbRow[];
  const now = Date.parse('2026-12-03T19:14:00Z');
  const found = rows.map((row) => ({ triplet: row.stationTriplet, ...latestSnwd(row) }));
  assert.equal(found.length, 2);
  for (const reading of found) {
    assert.equal(reading.observedAt, '2026-12-03T18:00:00.000Z');
    assert.equal(observationAgeMinutes(reading.observedAt, now), 74);
    assert.notEqual(reading.snowDepthIn, null);
  }
  assert.deepEqual(found.map((r) => r.snowDepthIn), [4, 0]);
});

test('a SCAN row is greyed with its age after 3 h and blank after 24 h, not nulled when merely stale', () => {
  const stations = nrcsScanStations();
  assert.equal(stations.length, 2);
  const configs = snowDepthStationConfigs().filter((c) => c.source === 'NRCS');
  assert.equal(configs.length, 2);
  const at = (minutes: number) => new Date(Date.now() - minutes * 60_000).toISOString();
  const row = (minutes: number) => measuredFromScanRow(configs[0], { config: stations[0], snowDepthIn: 4, observedAt: at(minutes) });
  const fresh = row(74);
  assert.equal(fresh.stale, false);
  assert.equal(fresh.snowDepthIn, 4);
  const old = row(5 * 60);
  assert.equal(old.stale, true);
  assert.equal(old.snowDepthIn, 4);
  assert.equal(old.ageMinutes, 300);
  const dropped = row(25 * 60);
  assert.equal(dropped.snowDepthIn, null);
});
