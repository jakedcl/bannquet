import assert from 'node:assert/strict';
import test from 'node:test';
import {
  DEFAULT_PLACE_ID,
  resolveSaltwaterPlace,
  stationQueryParam,
  milesBetween,
} from '@/lib/fishing/saltwater-place';

test('resolveSaltwaterPlace keeps legacy slugs and numeric CO-OPS ids', () => {
  assert.equal(resolveSaltwaterPlace(undefined).id, DEFAULT_PLACE_ID);
  assert.equal(resolveSaltwaterPlace('great-kills').id, '8519436');
  assert.equal(resolveSaltwaterPlace('8518750').id, '8518750');
  assert.equal(resolveSaltwaterPlace('st-george').slug, 'st-george');
  assert.equal(resolveSaltwaterPlace('nope').id, DEFAULT_PLACE_ID);
});

test('stationQueryParam prefers slug when the catalog station has one', () => {
  const stGeorge = resolveSaltwaterPlace('st-george');
  assert.equal(stationQueryParam(stGeorge), 'st-george');
  const portland = resolveSaltwaterPlace('8418150');
  assert.equal(stationQueryParam(portland), 'portland');
});

test('milesBetween is zero for the same point', () => {
  const place = resolveSaltwaterPlace('8531680');
  assert.equal(milesBetween(place.lat, place.lon, place), 0);
});