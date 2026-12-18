import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  allMtnPointPlaceIds,
  mtnForecastListNote,
  mtnPointProductForPlace,
} from '@/lib/mountain-weather/mtn-point-catalog';

test('mtn-points drives catalog notes for 53 mountains', () => {
  const ids = allMtnPointPlaceIds();
  assert.equal(ids.length, 53);
  assert.equal(mtnPointProductForPlace('mount-marcy'), 'enhanced');
  assert.equal(mtnPointProductForPlace('ampersand-mountain'), 'enhanced');
  assert.equal(mtnPointProductForPlace('bread-loaf-mountain'), 'standard');
  assert.equal(mtnPointProductForPlace('signal-mountain'), 'standard');
  assert.equal(mtnPointProductForPlace('algonquin-peak'), null);
  assert.equal(mtnPointProductForPlace('mount-washington'), null);
});

test('list note wording', () => {
  assert.equal(mtnForecastListNote('enhanced'), 'NWS mountain point forecast (hourly)');
  assert.equal(mtnForecastListNote('standard'), 'NWS mountain point forecast (standard)');
});