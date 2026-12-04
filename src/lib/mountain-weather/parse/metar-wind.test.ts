import assert from 'node:assert/strict';
import test from 'node:test';
import { fillMissingWindFromMetar, metarSpeedToKmh, parseMetarWind } from './metar-wind';

test('reads sustained wind and gust in knots from a KMWN METAR', () => {
  const wind = parseMetarWind('KMWN 040156Z 28054G63KT 0SM FZFG VV000 M01/M01 RMK VRY LGT GICG AND ICG');
  assert.deepEqual(wind, { directionDeg: 280, variable: false, speed: 54, gust: 63, unit: 'KT' });
  assert.equal(Math.round(metarSpeedToKmh(54, 'KT') * 0.621371), 62);
  assert.equal(Math.round(metarSpeedToKmh(63, 'KT') * 0.621371), 72);
});

test('reads a sustained-only group, calm, variable, and metres per second', () => {
  assert.deepEqual(parseMetarWind('KMWN 040054Z 28056KT 0SM FZFG VV000 M01/M01 RMK VRY LGT'), {
    directionDeg: 280, variable: false, speed: 56, gust: null, unit: 'KT',
  });
  assert.deepEqual(parseMetarWind('K1 010000Z 00000KT 10SM SKC'), {
    directionDeg: 0, variable: false, speed: 0, gust: null, unit: 'KT',
  });
  assert.deepEqual(parseMetarWind('K1 010000Z VRB05KT 10SM SKC'), {
    directionDeg: null, variable: true, speed: 5, gust: null, unit: 'KT',
  });
  const mps = parseMetarWind('K1 010000Z 27015G20MPS 10SM SKC');
  assert.equal(mps?.speed, 15);
  assert.equal(mps?.gust, 20);
  assert.equal(mps?.unit, 'MPS');
  assert.equal(metarSpeedToKmh(15, 'MPS'), 54);
});

test('reads a 3-digit speed used for 100 kt and above, and ignores remark number groups', () => {
  const wind = parseMetarWind('KMWN 010000Z 280110G125KT 0SM FZFG RMK 4/004 11008 21018');
  assert.deepEqual(wind, { directionDeg: 280, variable: false, speed: 110, gust: 125, unit: 'KT' });
  assert.equal(parseMetarWind('KMWN 010000Z RMK 28054G63KT'), null);
  assert.equal(parseMetarWind(''), null);
  assert.equal(parseMetarWind(null), null);
});

test('fills only the structured wind fields the observation left blank', () => {
  const fields: Array<{
    key: string; label: string; value: number | string | null; unit: string; qualityControl: string; qcFailed: boolean; observedAt?: string;
  }> = [
    { key: 'windSpeed', label: 'Wind speed', value: null, unit: 'km/h', qualityControl: 'Z', qcFailed: false },
    { key: 'windGust', label: 'Wind gust', value: 116.64, unit: 'km/h', qualityControl: 'C', qcFailed: false },
    { key: 'temperature', label: 'Temperature', value: -1, unit: '°C', qualityControl: 'V', qcFailed: false },
  ];
  fillMissingWindFromMetar(fields, 'KMWN 040156Z 28054G63KT 0SM FZFG VV000 M01/M01', '2026-12-04T01:56:00+00:00');
  const speed = fields.find((f) => f.key === 'windSpeed');
  const gust = fields.find((f) => f.key === 'windGust');
  const dir = fields.find((f) => f.key === 'windDirection');
  assert.equal(Math.round((speed?.value as number) * 0.621371), 62);
  assert.equal(speed?.unit, 'km/h');
  assert.equal(speed?.observedAt, '2026-12-04T01:56:00+00:00');
  // The structured gust is kept; it already matched 63 kt.
  assert.equal(gust?.value, 116.64);
  assert.equal(dir?.value, 280);
  assert.equal(dir?.unit, '°');
});

test('does nothing when there is no METAR, as with MMNV1', () => {
  const fields = [
    { key: 'windGust', label: 'Wind gust', value: 271.116, unit: 'km/h', qualityControl: 'S', qcFailed: false },
  ];
  fillMissingWindFromMetar(fields, '', '2026-12-04T02:05:00+00:00');
  assert.equal(fields.length, 1);
  assert.equal(fields[0].value, 271.116);
});
