import assert from 'node:assert/strict';
import test from 'node:test';
import {
  adkRowsToImport,
  countAdkImportsByPinKind,
  loadAdkImportPlan,
  readAdkDeepMatchCsv,
} from './adk-pins-import';

test('deep-match import count and pin kinds match plan', () => {
  const { pins, skipped } = loadAdkImportPlan();
  assert.equal(pins.length, 412);
  assert.equal(skipped.not_on_map, 412);
  assert.equal(skipped.on_map, 605);
  assert.equal(skipped.uncertain, 45);
  assert.equal(skipped.low_value_poi, 115);
  const byKind = countAdkImportsByPinKind(pins);
  assert.equal(byKind.View, 174);
  assert.equal(byKind.Camp, 109);
  assert.equal(byKind['Put-in'], 44);
  assert.equal(byKind.Parking, 42);
  assert.equal(byKind.Water, 40);
  assert.equal(byKind.Trailhead, 3);
});

test('verdict filter drops on_map and low_value_poi', () => {
  const rows = readAdkDeepMatchCsv(`pin_id,name,type,lat,lng,elevation_ft,match_layer,distance_m,confidence,verdict
0,A,viewpoints,44, -74,,,,,not_on_map
1,B,food,44,-74,,,,,low_value_poi
2,C,viewpoints,44,-74,,,,,on_map`);
  const { pins } = adkRowsToImport(rows);
  assert.equal(pins.length, 1);
  assert.equal(pins[0].title, 'A');
  assert.equal(pins[0].kind, 'view');
});