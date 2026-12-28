import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { readGribPoints } from '@/lib/mountain-weather/grib2';

/** A 25 x 21 cut of a real National Blend 6-hour snow field; expected values read with ecCodes. */
const file = new Uint8Array(readFileSync(new URL('./fixtures/nbm-asnow-high-peaks.grb2', import.meta.url)));

test('reads the nearest grid value at each place, on forward and backward rows', () => {
  const [algonquin, marcy, giant, whiteface] = readGribPoints(file, [
    { lat: 44.1435, lng: -73.9867 },
    { lat: 44.1128, lng: -73.9237 },
    { lat: 44.1612, lng: -73.7203 },
    { lat: 44.3659, lng: -73.9031 },
  ]);
  assert.ok(Math.abs(algonquin! - 0.0069967) < 1e-6);
  assert.ok(Math.abs(marcy! - 0.004006) < 1e-6);
  assert.ok(Math.abs(giant! - 0.001) < 1e-6);
  assert.equal(whiteface, null, 'north of the cut grid');
});

test('a cut-short file is an error, not wrong numbers', () => {
  assert.throws(() => readGribPoints(file.slice(0, 500), [{ lat: 44.1435, lng: -73.9867 }]));
});
