import assert from 'node:assert/strict';
import test from 'node:test';
import { nwsApparentTemperatureF, nwsHeatIndexF, nwsWindChillF } from './nws-apparent-temperature';

test('NWS wind chill edge cases from spec', () => {
  assert.equal(nwsWindChillF(15, 40), -8);
  assert.equal(nwsWindChillF(55, 20), null);
  assert.equal(nwsWindChillF(40, 2), null);
});

test('nwsApparentTemperatureF matches wind chill or air temp when heat index does not apply', () => {
  assert.equal(nwsApparentTemperatureF(15, 40, null), -8);
  assert.equal(nwsApparentTemperatureF(55, 20, null), 55);
  assert.equal(nwsApparentTemperatureF(40, 2, null), 40);
});

test('heat index requires RH at least 40%', () => {
  assert.equal(nwsHeatIndexF(90, 35), null);
  assert.equal(nwsHeatIndexF(90, 50), 95);
});