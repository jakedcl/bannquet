import assert from 'node:assert/strict';
import test from 'node:test';
import { stationKind, stationTypeBadgeLabel, stationWhere } from './station-kinds';

test('station type badge prefixes Station with a middle dot', () => {
  assert.equal(stationTypeBadgeLabel('Summit'), 'Station · Summit');
  assert.equal(stationTypeBadgeLabel('Weather station'), 'Station · Weather station');
});

test('observers are their own kind; others keep their tag', () => {
  assert.equal(stationKind({ tag: 'Summit' }), 'Summit');
  assert.equal(stationKind({ tag: 'Weather station', observer: true }), 'Observer');
});

test('snow-depth sources are the Snow kind, even when a person reports them', () => {
  assert.equal(stationKind({ tag: 'Mountainside', source: 'NOHRSC' }), 'Snow');
  assert.equal(stationKind({ tag: 'Weather station', observer: true, source: 'COCORAHS' }), 'Snow');
  assert.equal(stationKind({ tag: 'Summit', source: 'MWO' }), 'Summit');
});

test('airports carry Both, every other weather station is Land', () => {
  assert.equal(stationWhere({ tag: 'Airport' }), 'Both');
  for (const tag of ['Summit', 'Mountainside', 'Weather station', 'Road'] as const) {
    assert.equal(stationWhere({ tag }), 'Land');
  }
});
