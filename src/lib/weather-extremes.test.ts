import assert from 'node:assert/strict';
import test from 'node:test';
import { extremeStatsFromStations, type ExtremeStation } from './weather-extremes';

const saranac: ExtremeStation = {
  stationId: 'KSLK', name: 'Saranac Lake', tag: 'Airport', state: 'NY', elevationFt: 1663,
  temperature: 18, windChill: 4, windSpeed: 20, windGust: 35,
};
const washington: ExtremeStation = {
  stationId: 'KMWN', name: 'Mount Washington', tag: 'Summit', state: 'NH', elevationFt: 6262,
  temperature: 12, windChill: -2, windSpeed: 40, windGust: 55,
};

const byLabel = (stations: ExtremeStation[]) =>
  Object.fromEntries(extremeStatsFromStations(stations).map((stat) => [stat.label, stat]));

test('each extreme names the station it came from, with what kind of station it is', () => {
  const stats = byLabel([saranac, washington]);
  assert.equal(stats['HIGHEST WIND'].value, '40 mph, gusts 55');
  assert.equal(stats['HIGHEST WIND'].location, 'Mount Washington · summit, 6,262 ft');
  assert.equal(stats['HIGHEST TEMP'].value, '18°F');
  assert.equal(stats['HIGHEST TEMP'].location, 'Saranac Lake · airport, 1,663 ft');
  assert.equal(stats['COLDEST FEELS-LIKE'].value, '-2°F');
  assert.equal(stats['COLDEST FEELS-LIKE'].stationId, 'KMWN');
});

test('labels never say summit or valley: the station name says it', () => {
  const labels = extremeStatsFromStations([saranac, washington]).map((stat) => stat.label);
  assert.deepEqual(labels, ['HIGHEST WIND', 'HIGHEST TEMP', 'COLDEST FEELS-LIKE']);
});

test('a valley station can win the wind when it is the windiest, and is named for itself', () => {
  const windyTown: ExtremeStation = { ...saranac, windSpeed: 60, windGust: null };
  const stats = byLabel([windyTown, washington]);
  assert.equal(stats['HIGHEST WIND'].value, '60 mph');
  assert.match(stats['HIGHEST WIND'].location, /^Saranac Lake · airport/);
});

test('a gust counts as wind when it beats the sustained speed of another station', () => {
  const gusty: ExtremeStation = { ...saranac, windSpeed: 10, windGust: 70 };
  assert.equal(byLabel([gusty, washington])['HIGHEST WIND'].value, '10 mph, gusts 70');
});

test('missing wind gust stays plain', () => {
  const stats = extremeStatsFromStations([{ ...saranac, windSpeed: 10, windGust: null }]);
  assert.equal(stats[0]?.value, '10 mph');
});

test('no stations, no stats', () => {
  assert.deepEqual(extremeStatsFromStations([]), []);
});

test('a station with only a gust can win wind but never temperature or feels-like', () => {
  const mansfield: ExtremeStation = {
    stationId: 'MMNV1', name: 'Mount Mansfield', tag: 'Summit', state: 'VT', elevationFt: 3891,
    temperature: null, windChill: null, windSpeed: null, windGust: 51,
  };
  const stats = byLabel([saranac, mansfield]);
  assert.equal(stats['HIGHEST WIND'].value, 'gusts 51 mph');
  assert.match(stats['HIGHEST WIND'].location, /Mount Mansfield/);
  assert.match(stats['HIGHEST TEMP'].location, /Saranac Lake/);
  assert.match(stats['COLDEST FEELS-LIKE'].location, /Saranac Lake/);
});

test('with no temperatures anywhere only the wind line remains', () => {
  const windOnly: ExtremeStation = { ...saranac, temperature: null, windChill: null };
  assert.deepEqual(extremeStatsFromStations([windOnly]).map((s) => s.label), ['HIGHEST WIND']);
});

test('an old reading cannot win a headline while a fresh one is available', () => {
  const old: ExtremeStation = { ...washington, windSpeed: 80, windGust: 99, ageMinutes: 118 };
  const fresh: ExtremeStation = { ...saranac, windSpeed: 10, windGust: null, ageMinutes: 5 };
  assert.match(byLabel([old, fresh])['HIGHEST WIND'].location, /Saranac Lake/);
});

test('when every reading is old they still rank, and each line carries its age', () => {
  const old: ExtremeStation = { ...washington, ageMinutes: 118 };
  const stats = extremeStatsFromStations([old]);
  assert.equal(stats[0]?.ageMinutes, 118);
});

test('on an exact tie the newer reading wins, whatever the list order', () => {
  const older: ExtremeStation = { ...washington, stationId: 'KMWN', name: 'Mount Washington (NWS station)', ageMinutes: 60 };
  const newest: ExtremeStation = { ...washington, stationId: 'SUMT', name: 'Mount Washington (Observatory tower)', ageMinutes: 1 };
  for (const order of [[older, newest], [newest, older]]) {
    const stats = byLabel(order);
    assert.equal(stats['HIGHEST WIND'].stationId, 'SUMT');
    assert.equal(stats['COLDEST FEELS-LIKE'].stationId, 'SUMT');
  }
});

test('a stale station never reaches the headline numbers, even with the strongest wind', () => {
  const stale: ExtremeStation = { ...washington, windSpeed: 90, windGust: 120, temperature: 99, windChill: -50, ageMinutes: 300, stale: true };
  const stats = byLabel([stale, saranac]);
  assert.match(stats['HIGHEST WIND'].location, /Saranac Lake/);
  assert.match(stats['HIGHEST TEMP'].location, /Saranac Lake/);
  assert.match(stats['COLDEST FEELS-LIKE'].location, /Saranac Lake/);
  assert.deepEqual(extremeStatsFromStations([stale]), []);
});
