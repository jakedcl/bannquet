import assert from 'node:assert/strict';
import test from 'node:test';
import { nwsForecastSourceTag } from '@/lib/mountain-weather/forecast-source-tag';

test('nwsForecastSourceTag uses office and product', () => {
  assert.equal(nwsForecastSourceTag('GYX', 'grid'), 'NWS Gray (GYX) · Grid');
  assert.equal(nwsForecastSourceTag('BTV', 'rec'), 'NWS Burlington (BTV) · REC');
});