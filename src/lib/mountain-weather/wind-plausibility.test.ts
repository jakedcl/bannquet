import assert from 'node:assert/strict';
import test from 'node:test';
import {
  MAX_PLAUSIBLE_WIND_MPH,
  omitImplausibleWindFields,
  plausibleWind,
} from './wind-plausibility';

test('the MMNV1 168 mph gust-only spike is dropped, and so is a 280 mph gust over calm wind', () => {
  // 271.116 km/h, QC S, no sustained wind: the 2026-12-04T02:05Z NWS observation.
  assert.deepEqual(plausibleWind(null, 168), { windSpeed: null, windGust: null });
  // 334.224 km/h, QC C, no sustained wind: the 2026-12-03T16:05Z observation (208 mph).
  assert.deepEqual(plausibleWind(null, 208), { windSpeed: null, windGust: null });
  // 182.844 km/h, QC C, no sustained wind: 114 mph at 19:05Z the same day.
  assert.deepEqual(plausibleWind(null, 114), { windSpeed: null, windGust: null });
  // A calm verified speed with a huge gust, as Jake has seen at Mansfield.
  assert.deepEqual(plausibleWind(0, 280), { windSpeed: 0, windGust: null });
});

test('a rejected gust is missing; there is no fallback to the bad number', () => {
  const wind = plausibleWind(null, 168);
  assert.equal(wind.windGust, null);
  assert.equal(wind.windSpeed, null);
});

test('real Mount Washington gusts still pass', () => {
  // Observatory-style pair, and the 10/70 case already used on the home card.
  assert.deepEqual(plausibleWind(120, 150), { windSpeed: 120, windGust: 150 });
  assert.deepEqual(plausibleWind(80, 99), { windSpeed: 80, windGust: 99 });
  assert.deepEqual(plausibleWind(40, 55), { windSpeed: 40, windGust: 55 });
  assert.deepEqual(plausibleWind(10, 70), { windSpeed: 10, windGust: 70 });
  // METAR 28054G63KT, once converted: 62 mph sustained, 72 mph gust, no structured speed in the API.
  assert.deepEqual(plausibleWind(62, 72), { windSpeed: 62, windGust: 72 });
});

test('a modest gust with no sustained wind is kept, as a real 51 mph Mansfield gust-only report would be', () => {
  assert.deepEqual(plausibleWind(null, 51), { windSpeed: null, windGust: 51 });
  assert.deepEqual(plausibleWind(null, 60), { windSpeed: null, windGust: 60 });
  assert.deepEqual(plausibleWind(null, 61), { windSpeed: null, windGust: null });
});

test('a gust above the 231 mph world record is dropped, and a tying 231 mph gust with strong sustained wind is kept', () => {
  assert.equal(MAX_PLAUSIBLE_WIND_MPH, 231);
  assert.deepEqual(plausibleWind(180, 232), { windSpeed: 180, windGust: null });
  assert.deepEqual(plausibleWind(180, 231), { windSpeed: 180, windGust: 231 });
  assert.deepEqual(plausibleWind(280, 40), { windSpeed: null, windGust: 40 });
  assert.deepEqual(plausibleWind(-1, 20), { windSpeed: null, windGust: 20 });
});

test('station-page fields drop a 168 mph gust-only reading and keep a daily max under the ceiling', () => {
  const { fields, rejected } = omitImplausibleWindFields([
    { sourceKey: 'windGust', label: 'Wind gust', group: 'wind', unit: 'mph', value: 168 },
    { sourceKey: 'temperature', label: 'Air temperature', group: 'temperature', unit: '°F', value: 20 },
    { sourceKey: 'maxdailygust', label: "Today's strongest gust", group: 'wind', unit: 'mph', value: 80 },
  ]);
  assert.deepEqual(fields.map((f) => f.sourceKey).sort(), ['maxdailygust', 'temperature']);
  assert.deepEqual(rejected, [{ sourceKey: 'windGust', reason: 'an implausible wind reading, treated as missing' }]);
});
