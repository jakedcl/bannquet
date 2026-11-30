import assert from 'node:assert/strict';
import test from 'node:test';
import { parseAsrcSummit, parseAsrcTime } from './asrc-whiteface-summit';
import { parseWeatherLinkEmbed } from './weatherlink-embed';
import { asrcStationConfigs, weatherLinkStationConfigs } from '../conditions-stations';

test('a WeatherLink page becomes a dated reading, and its daily gust is ignored', () => {
  const reading = parseWeatherLinkEmbed(
    JSON.stringify({ temperature: 37, temperatureFeelLike: 28, wind: 14, gust: 42, tempUnits: '&deg;F', windUnits: 'mph', lastReceived: 1796063950000 }),
  );
  assert.equal(reading.tempF, 37);
  assert.equal(reading.feelsLikeF, 28);
  assert.equal(reading.windMph, 14);
  assert.equal(reading.observedAt, '2026-11-30T18:39:10.000Z');
  assert.ok(!('gust' in reading));
});

test('WeatherLink units are converted and blanks stay null', () => {
  const reading = parseWeatherLinkEmbed(
    JSON.stringify({ temperature: 0, temperatureFeelLike: '--', wind: 16.09, tempUnits: '&deg;C', windUnits: 'km/h', lastReceived: null }),
  );
  assert.equal(reading.tempF, 32);
  assert.equal(reading.feelsLikeF, null);
  assert.equal(reading.windMph, 10);
  assert.equal(reading.observedAt, null);
});

test('a WeatherLink page that is not public is an error', () => {
  assert.throws(() => parseWeatherLinkEmbed(JSON.stringify({ noAccess: true })));
});

test('ASRC time stamps: zones are kept, plain times are Eastern, junk is null', () => {
  assert.equal(parseAsrcTime('2026-11-30T18:35:00Z'), '2026-11-30T18:35:00.000Z');
  assert.equal(parseAsrcTime('2026-11-30 13:35:00'), '2026-11-30T18:35:00.000Z'); // EST, UTC-5
  assert.equal(parseAsrcTime('2026-07-04 13:35'), '2026-07-04T17:35:00.000Z'); // EDT, UTC-4
  assert.equal(parseAsrcTime('November 30, 2026 1:35 PM'), '2026-11-30T18:35:00.000Z');
  assert.equal(parseAsrcTime('not a date'), null);
  assert.equal(parseAsrcTime(undefined), null);
});

test('ASRC summit JSON: "--" means no reading, and a future time is thrown away', () => {
  const now = Date.parse('2026-11-30T18:40:00Z');
  const good = parseAsrcSummit(
    JSON.stringify({ DateTime: { value: '2026-11-30T18:35:00Z' }, Temp_degF: { value: '12.5' }, WindChill_F: { value: '--' }, WS_mph: { value: 61 } }),
    now,
  );
  assert.equal(good.tempF, 12.5);
  assert.equal(good.feelsLikeF, null);
  assert.equal(good.windMph, 61);
  assert.equal(good.observedAt, '2026-11-30T18:35:00.000Z');
  const future = parseAsrcSummit(JSON.stringify({ DateTime: { value: '2026-11-30T23:35:00Z' }, Temp_degF: { value: 12 } }), now);
  assert.equal(future.observedAt, null);
});

test('Whiteface summit and the two Saddleback stations are configured', () => {
  assert.equal(asrcStationConfigs()[0]?.name, 'Whiteface Mountain');
  assert.equal(asrcStationConfigs()[0]?.tag, 'Summit');
  const names = weatherLinkStationConfigs().map((c) => `${c.name}:${c.tag}`).sort();
  assert.deepEqual(names, ['Saddleback summit:Summit', 'Saddleback top of Rangeley Express:Mountainside']);
  for (const c of weatherLinkStationConfigs()) assert.match(c.shareId, /^[0-9a-f]{32}$/);
});
