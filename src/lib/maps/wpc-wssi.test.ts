import assert from 'node:assert/strict';
import { test } from 'node:test';
import { WPC_WSSI_FILL_COLOR, WPC_WSSI_OVERALL_LAYER_ID, WPC_WSSI_PERIOD_OPTIONS } from './wpc-wssi';

test('WPC overall impact layer ids match MapServer', () => {
  assert.equal(WPC_WSSI_OVERALL_LAYER_ID.day1, 1);
  assert.equal(WPC_WSSI_OVERALL_LAYER_ID.day2, 2);
  assert.equal(WPC_WSSI_OVERALL_LAYER_ID.day3, 3);
  assert.equal(WPC_WSSI_OVERALL_LAYER_ID['days1-3'], 4);
});

test('WSSI period labels include four windows', () => {
  assert.equal(WPC_WSSI_PERIOD_OPTIONS.length, 4);
  assert.ok(WPC_WSSI_PERIOD_OPTIONS.some((row) => row.label === 'Days 1–3'));
});

test('WSSI fill color expression keys on impact', () => {
  assert.equal(WPC_WSSI_FILL_COLOR[0], 'match');
});