import assert from 'node:assert/strict';
import test from 'node:test';
import {
  dropAfterMinutes,
  dropAfterPhrase,
  FRESHNESS_CUTOFFS,
  headlineWindowMinutes,
  isDroppedFor,
  isStaleFor,
  staleAfterMinutes,
  stationReceiptHours,
} from '@/lib/mountain-weather/freshness-cutoffs';
import { storedReadingMaxAgeMinutes } from '@/lib/mountain-weather/station-store-merge';
import { observationAgeLine } from '@/lib/mountain-weather/observation-age';

const H = 60;

test('the cutoff table holds the agreed numbers, each with a reason', () => {
  const expected: Record<string, [number | null, number]> = {
    NWS: [90, 6 * H],
    MWO: [20, 6 * H],
    NYSM: [20, 6 * H],
    COMPASS: [90, 6 * H],
    WEATHERLINK: [15, 6 * H],
    AMBIENT: [15, 6 * H],
    ASRC: [60, 6 * H],
    RESORT: [null, 6 * H],
    OBSERVER: [48 * H, 72 * H],
    COCORAHS: [48 * H, 72 * H],
    NRCS: [3 * H, 24 * H],
    NOHRSC: [48 * H, 96 * H],
    NWS_HYD: [48 * H, 96 * H],
  };
  for (const [source, [stale, drop]] of Object.entries(expected)) {
    const row = FRESHNESS_CUTOFFS[source as keyof typeof FRESHNESS_CUTOFFS];
    assert.equal(row.staleAfterMin, stale, `${source} stale`);
    assert.equal(row.dropAfterMin, drop, `${source} drop`);
  }
  for (const [source, row] of Object.entries(FRESHNESS_CUTOFFS)) {
    assert.ok(row.why.length > 10, `${source} says why`);
    if (row.staleAfterMin !== null) assert.ok(row.staleAfterMin < row.dropAfterMin, `${source}: stale comes before drop`);
  }
});

test('the headline window is the source stale cutoff, so a 5-minute mesonet cannot claim "right now" at 90 minutes', () => {
  assert.equal(headlineWindowMinutes('MWO'), 20);
  assert.equal(headlineWindowMinutes('NYSM'), 20);
  assert.equal(headlineWindowMinutes('NWS'), 90);
  assert.equal(headlineWindowMinutes('RESORT'), 0);
  // Daily and table sources are shown with their age but are never "right now".
  for (const source of ['OBSERVER', 'COCORAHS', 'NOHRSC', 'NWS_HYD'] as const) assert.equal(headlineWindowMinutes(source), 0, source);
  assert.equal(headlineWindowMinutes('NRCS'), 180);
  // Whatever counts as "right now" is never older than the source's own stale cutoff.
  for (const [source, row] of Object.entries(FRESHNESS_CUTOFFS)) {
    assert.ok(row.headlineMaxMin <= (row.staleAfterMin ?? 0), `${source}: headline window within the stale cutoff`);
  }
});

test('an NWS report is greyed with its age from 90 minutes, and dropped only after 6 hours', () => {
  assert.equal(isStaleFor('NWS', 89), false);
  assert.equal(isStaleFor('NWS', 91), true);
  // Used to be dropped at 2 hours; now greyed, not dropped.
  assert.equal(isStaleFor('NWS', 150), true);
  assert.equal(isDroppedFor('NWS', 150), false);
  assert.equal(isDroppedFor('NWS', 6 * H), false);
  assert.equal(isDroppedFor('NWS', 6 * H + 1), true);
  assert.equal(dropAfterPhrase('NWS'), '6 hours');
  assert.equal(dropAfterPhrase('NOHRSC'), '4 days');
});

test('an unknown age is old and dropped; a source with no time is never live', () => {
  assert.equal(isStaleFor('NWS', null), true);
  assert.equal(isDroppedFor('NWS', null), true);
  assert.equal(staleAfterMinutes('RESORT'), null);
  assert.equal(isStaleFor('RESORT', 1), true);
});

test('the stored-reading cap is the source drop cutoff', () => {
  for (const source of Object.keys(FRESHNESS_CUTOFFS)) {
    assert.equal(storedReadingMaxAgeMinutes(source), dropAfterMinutes(source as keyof typeof FRESHNESS_CUTOFFS));
  }
});

test('"Live" follows the source cutoff: 45 minutes is live for NWS, not for a mesonet', () => {
  assert.equal(observationAgeLine({ ageMinutes: 45, stale: false, source: 'NWS' }).prefix, 'Live');
  assert.equal(observationAgeLine({ ageMinutes: 45, stale: false, source: 'MWO' }).prefix, 'Recorded');
});

test('a daily CoCoRaHS report is not late on the sources list after two hours', () => {
  assert.equal(stationReceiptHours('COCORAHS') * 2 * 60, 48 * H);
  assert.equal(stationReceiptHours('NWS_HYD') * 2 * 60, 48 * H);
  assert.equal(stationReceiptHours('NWS') * 2 * 60, 90);
  assert.equal(isStaleFor('COCORAHS', 40 * H), false);
  assert.equal(isStaleFor('COCORAHS', 49 * H), true);
});
