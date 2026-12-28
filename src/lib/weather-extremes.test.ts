import assert from 'node:assert/strict';
import test from 'node:test';
import { compassPoint, extremeStatsFromStations, type ExtremeStation } from './weather-extremes';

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
  assert.equal(stats['LOWEST TEMP'].value, '12°F');
  assert.equal(stats['LOWEST TEMP'].stationId, 'KMWN');
});

test('cards get the wind split: main speed, gusts on a second line, station name apart from its kind', () => {
  const wind = byLabel([saranac, washington])['HIGHEST WIND'];
  assert.equal(wind.valueMain, '40 mph');
  assert.equal(wind.valueNote, 'gusts 55');
  assert.equal(wind.stationName, 'Mount Washington');
  assert.equal(wind.stationKind, 'summit, 6,262 ft');
  const steady = byLabel([{ ...washington, windGust: null }])['HIGHEST WIND'];
  assert.equal(steady.valueMain, '40 mph');
  assert.equal(steady.valueNote, undefined);
  const gustsOnly = byLabel([{ ...washington, windSpeed: null }])['HIGHEST WIND'];
  assert.equal(gustsOnly.valueMain, '55 mph');
  assert.equal(gustsOnly.valueNote, 'gusts only');
});

test('labels never say summit or valley: the station name says it', () => {
  const labels = extremeStatsFromStations([saranac, washington]).map((stat) => stat.label);
  assert.deepEqual(labels, ['HIGHEST WIND', 'HIGHEST TEMP', 'LOWEST TEMP']);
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
  assert.match(stats['LOWEST TEMP'].location, /Saranac Lake/);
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

test('when every reading is past its window there is no headline, and an in-window line carries its age', () => {
  assert.deepEqual(extremeStatsFromStations([{ ...washington, ageMinutes: 118 }]), []);
  assert.equal(extremeStatsFromStations([{ ...washington, ageMinutes: 80 }])[0]?.ageMinutes, 80);
});

test('the 208 mph case: a gust filled in from an earlier report never feeds the headline', () => {
  // MMNV1 2026-12-03: row is 6 min old (the newest report), the 334 km/h (208 mph) gust is 150 min old.
  const mansfield: ExtremeStation = {
    source: 'NWS', stationId: 'MMNV1', name: 'Mount Mansfield', tag: 'Summit', state: 'VT', elevationFt: 3891,
    temperature: null, windChill: null, windSpeed: null, windGust: 208, ageMinutes: 6, fieldAgeMinutes: { windGust: 150 },
  };
  const calm: ExtremeStation = { ...saranac, source: 'NWS', ageMinutes: 10 };
  const wind = byLabel([mansfield, calm])['HIGHEST WIND'];
  assert.match(wind.location, /Saranac Lake/);
  assert.equal(wind.value, '20 mph, gusts 35');
  // With nothing else reporting, there is no wind line at all.
  assert.deepEqual(extremeStatsFromStations([mansfield]), []);
});

test('a fresh MMNV1 168 mph gust-only spike never wins the headline', () => {
  const mansfield: ExtremeStation = {
    source: 'NWS', stationId: 'MMNV1', name: 'Mount Mansfield', tag: 'Summit', state: 'VT', elevationFt: 3891,
    temperature: null, windChill: null, windSpeed: null, windGust: 168, ageMinutes: 6,
  };
  const wind = byLabel([mansfield, saranac])['HIGHEST WIND'];
  assert.match(wind.location, /Saranac Lake/);
  assert.equal(wind.value, '20 mph, gusts 35');
  assert.deepEqual(extremeStatsFromStations([mansfield]), []);
});

test('a 0 mph sustained wind with a 280 mph gust does not fall back to the bad gust', () => {
  const mansfield: ExtremeStation = {
    source: 'NWS', stationId: 'MMNV1', name: 'Mount Mansfield', tag: 'Summit', state: 'VT', elevationFt: 3891,
    temperature: null, windChill: null, windSpeed: 0, windGust: 280, ageMinutes: 5,
  };
  // Calm wind is kept; the gust is missing, so this station cannot beat a real reading.
  const wind = byLabel([mansfield, washington])['HIGHEST WIND'];
  assert.equal(wind.value, '40 mph, gusts 55');
  assert.match(wind.location, /Mount Washington/);
});

test('a number inside the window shows its own age, not the row age', () => {
  const s: ExtremeStation = { ...washington, source: 'NWS', ageMinutes: 6, fieldAgeMinutes: { windGust: 70 } };
  const wind = byLabel([s])['HIGHEST WIND'];
  assert.equal(wind.value, '40 mph, gusts 55');
  assert.equal(wind.ageMinutes, 70);
  assert.equal(byLabel([s])['HIGHEST TEMP'].ageMinutes, 6);
});

test('the window is per source: a 5-minute mesonet at 30 minutes does not claim "right now"', () => {
  const mesonet: ExtremeStation = { ...washington, source: 'MWO', windSpeed: 120, windGust: 150, ageMinutes: 30 };
  const nws: ExtremeStation = { ...saranac, source: 'NWS', ageMinutes: 30 };
  assert.match(byLabel([mesonet, nws])['HIGHEST WIND'].location, /Saranac Lake/);
  const fresh = { ...mesonet, ageMinutes: 12 };
  assert.match(byLabel([fresh, nws])['HIGHEST WIND'].location, /Mount Washington/);
});

test('a number the source quality control failed stays out of the headline', () => {
  const flagged: ExtremeStation = { ...washington, source: 'NWS', windSpeed: 30, windGust: 208, ageMinutes: 5, unverified: ['windGust'] };
  const wind = byLabel([flagged])['HIGHEST WIND'];
  assert.equal(wind.value, '30 mph');
});

test('on an exact tie the newer reading wins, whatever the list order', () => {
  const older: ExtremeStation = { ...washington, stationId: 'KMWN', name: 'Mount Washington (NWS station)', ageMinutes: 60 };
  const newest: ExtremeStation = { ...washington, stationId: 'SUMT', name: 'Mount Washington (Observatory tower)', ageMinutes: 1 };
  for (const order of [[older, newest], [newest, older]]) {
    const stats = byLabel(order);
    assert.equal(stats['HIGHEST WIND'].stationId, 'SUMT');
    assert.equal(stats['LOWEST TEMP'].stationId, 'SUMT');
  }
});

test('a stale station never reaches the headline numbers, even with the strongest wind', () => {
  const stale: ExtremeStation = { ...washington, windSpeed: 90, windGust: 120, temperature: 99, windChill: -50, ageMinutes: 300, stale: true };
  const stats = byLabel([stale, saranac]);
  assert.match(stats['HIGHEST WIND'].location, /Saranac Lake/);
  assert.match(stats['HIGHEST TEMP'].location, /Saranac Lake/);
  assert.match(stats['LOWEST TEMP'].location, /Saranac Lake/);
  assert.deepEqual(extremeStatsFromStations([stale]), []);
});

const snowy = (id: string, depth: number | null, extra: Partial<ExtremeStation> = {}): ExtremeStation => ({
  stationId: id, name: id, tag: 'Weather station', state: 'NY', elevationFt: 1000,
  temperature: 30, windChill: 25, windSpeed: 5, windGust: null, snowDepthIn: depth, ageMinutes: 5, ...extra,
});

test('deepest snow comes from stations with a snow sensor, and names the station', () => {
  const stations = [snowy('A', 0), snowy('B', 4.5), snowy('C', 1), snowy('D', 0), snowy('E', 2)];
  const stat = extremeStatsFromStations(stations).find((s) => s.label === 'DEEPEST SNOW');
  assert.equal(stat?.value, '4.5 in');
  assert.equal(stat?.stationId, 'B');
});

test('when no sensor station has snow the stat says so, without naming a station', () => {
  const stations = ['A', 'B', 'C', 'D', 'E'].map((id) => snowy(id, 0));
  const stat = extremeStatsFromStations(stations).find((s) => s.label === 'DEEPEST SNOW');
  assert.equal(stat?.value, 'No snow');
  assert.equal(stat?.stationId, undefined);
  assert.match(stat?.location ?? '', /5 stations/);
});

test('with fewer than five snow sensors reporting there is no snow stat at all', () => {
  const stations = [snowy('A', 3), snowy('B', 2), snowy('C', null), snowy('D', null)];
  assert.equal(extremeStatsFromStations(stations).some((s) => s.label === 'DEEPEST SNOW'), false);
});

test('an old or undated snow reading cannot be the deepest', () => {
  const stations = [snowy('A', 1), snowy('B', 0), snowy('C', 0), snowy('D', 0), snowy('E', 0), snowy('OLD', 30, { stale: true, ageMinutes: 400 }), snowy('UNDATED', 40, { undated: true, ageMinutes: null })];
  const stat = extremeStatsFromStations(stations).find((s) => s.label === 'DEEPEST SNOW');
  assert.equal(stat?.stationId, 'A');
});

test('cards carry extra readings only when the same station sent them', () => {
  const withExtras = { ...washington, columns: { windDir: 315, humidity: 71 } };
  const stats = byLabel([saranac, withExtras]);
  assert.deepEqual(stats['HIGHEST WIND'].extras, ['From NW · feels like -2°']);
  assert.deepEqual(stats['LOWEST TEMP'].extras, ['Humidity 71%']);
  assert.equal(stats['HIGHEST TEMP'].extras, undefined);
  assert.deepEqual(byLabel([washington])['HIGHEST WIND'].extras, ['feels like -2°']);
});

test('compass points come from the degrees the station sent', () => {
  assert.equal(compassPoint(0), 'N');
  assert.equal(compassPoint(360), 'N');
  assert.equal(compassPoint(315), 'NW');
  assert.equal(compassPoint(95), 'E');
});

test('the observer snow report carries the deepest live sensor reading with its own station and age', () => {
  const sensors: ExtremeStation[] = [3, 2, 1, 0.5, 0.2].map((d, i) => ({
    stationId: `S${i}`, name: `Sensor ${i}`, tag: 'Mountainside', state: 'NY', elevationFt: 3000,
    temperature: 20, windChill: null, windSpeed: 5, windGust: null, snowDepthIn: d, ageMinutes: 5,
  }));
  const observer: ExtremeStation = {
    stationId: 'COOP1', name: 'Mansfield', tag: 'Summit', state: 'VT', elevationFt: 3944,
    temperature: null, windChill: null, windSpeed: null, windGust: null, snowDepthIn: 8, observer: true, ageMinutes: 1080,
  };
  const stat = byLabel([...sensors, observer])['DEEPEST SNOW, DAILY REPORT'];
  assert.equal(stat.valueMain, '8 in');
  assert.deepEqual(stat.sensorSnow, { value: '3 in', stationName: 'Sensor 0', stationId: 'S0', ageMinutes: 5 });
});

test('the lowest temp card carries the lowest reported wind chill, with its station and age', () => {
  const cold: ExtremeStation = { ...washington, reportedWindChill: -2, ageMinutes: 8, observedAt: '2026-12-03T20:00:00Z' };
  const chillier: ExtremeStation = {
    ...saranac, temperature: 18, windChill: -8, reportedWindChill: -8, ageMinutes: 4, observedAt: '2026-12-03T20:04:00Z',
  };
  const low = byLabel([cold, chillier])['LOWEST TEMP'];
  assert.equal(low.value, '12°F');
  assert.equal(low.stationId, 'KMWN');
  assert.deepEqual(low.lowestWindChill, {
    value: '-8°F', stationName: 'Saranac Lake', stationId: 'KSLK', ageMinutes: 4, observedAt: '2026-12-03T20:04:00Z',
  });
});

test('a feels-like that is not a reported wind chill does not appear on the lowest temp card', () => {
  const heat: ExtremeStation = { ...saranac, temperature: 86, windChill: 91, reportedWindChill: undefined, ageMinutes: 5 };
  const low = byLabel([heat, { ...washington, temperature: 80, windChill: 80, ageMinutes: 5 }])['LOWEST TEMP'];
  assert.equal(low.lowestWindChill, undefined);
});

test('a stale or out-of-window reported wind chill cannot be the lowest, and none means no extra line', () => {
  const stale: ExtremeStation = { ...washington, reportedWindChill: -40, ageMinutes: 300, stale: true };
  const oldField: ExtremeStation = {
    ...saranac, source: 'NWS', reportedWindChill: -30, ageMinutes: 6, fieldAgeMinutes: { windChill: 200 },
  };
  const fresh: ExtremeStation = { ...washington, stationId: 'SUMT', name: 'Observatory tower', reportedWindChill: -5, ageMinutes: 3 };
  const low = byLabel([stale, oldField, fresh])['LOWEST TEMP'];
  assert.deepEqual(low.lowestWindChill, { value: '-5°F', stationName: 'Observatory tower', stationId: 'SUMT', ageMinutes: 3 });
  assert.equal(byLabel([saranac, washington])['LOWEST TEMP'].lowestWindChill, undefined);
});

test('the lowest wind chill still leaves the humidity line on the lowest temp card', () => {
  const cold: ExtremeStation = {
    ...washington, reportedWindChill: -2, columns: { humidity: 71 }, ageMinutes: 5,
  };
  const low = byLabel([saranac, cold])['LOWEST TEMP'];
  assert.deepEqual(low.extras, ['Humidity 71%']);
  assert.equal(low.lowestWindChill?.value, '-2°F');
});

test('the Mansfield stake counts as a once-a-day snow report, and an old one does not', () => {
  const observer: ExtremeStation = {
    stationId: 'COOP1', name: 'Gray Knob', tag: 'Mountainside', state: 'NH', elevationFt: 4370,
    temperature: null, windChill: null, windSpeed: null, windGust: null, snowDepthIn: 2, observer: true, ageMinutes: 700,
  };
  const stake: ExtremeStation = { ...observer, stationId: 'MANSFIELD-HYD', name: 'Mount Mansfield snow stake', source: 'NWS_HYD', observer: undefined, snowDepthIn: 8 };
  // A live station is needed before any headline is made.
  assert.equal(byLabel([washington, observer, stake])['DEEPEST SNOW, DAILY REPORT'].valueMain, '8 in');
  assert.equal(byLabel([washington, observer, { ...stake, stale: true }])['DEEPEST SNOW, DAILY REPORT'].valueMain, '2 in');
});
