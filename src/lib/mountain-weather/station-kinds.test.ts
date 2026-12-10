import assert from 'node:assert/strict';
import test from 'node:test';
import { stationKind, stationWhere } from './station-kinds';

test('observers are their own kind; others keep their tag', () => {
  assert.equal(stationKind({ tag: 'Summit' }), 'Summit');
  assert.equal(stationKind({ tag: 'Weather station', observer: true }), 'Observer');
});

test('airports carry Both, every other weather station is Land', () => {
  assert.equal(stationWhere({ tag: 'Airport' }), 'Both');
  for (const tag of ['Summit', 'Mountainside', 'Weather station', 'Road'] as const) {
    assert.equal(stationWhere({ tag }), 'Land');
  }
});
