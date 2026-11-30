import assert from 'node:assert/strict';
import test from 'node:test';
import { parseMesonetLatest } from './mesonet-mwo';
import { mesonetStationConfigs } from '../conditions-stations';

const sensor = (value: number, qa_flag = 0) => ({ value, qa_flag });
const measurement = (measurement_key: string, unitSymbol: string, sensors: ReturnType<typeof sensor>[]) => ({
  measurement_key,
  unitSymbol,
  sensors,
});

const FEED = JSON.stringify([
  {
    stationId: 'SUMT',
    metadata: { stationLongName: 'Observatory Tower', latitude: 44.27, longitude: -71.3, elevationMasl: 1923, stationDecommissionDate: null },
    latest: {
      date: '2026-11-30T15:45:00Z',
      measurements: [
        measurement('air_temperature', 'degC', [sensor(-1)]),
        measurement('wind_speed', 'kt', [sensor(40, 1), sensor(41.3), sensor(38.6)]),
        measurement('wind_speed_peak', 'kt', [sensor(46.3)]),
      ],
    },
  },
  {
    stationId: 'CANN',
    metadata: { stationLongName: 'Cannon Mountain', elevationMasl: 1232, stationDecommissionDate: null },
    latest: {
      date: '2026-11-30T15:45:00Z',
      measurements: [
        measurement('air_temperature', 'degC', [sensor(2.34)]),
        measurement('wind_speed', 'mps', [sensor(6.2)]),
      ],
    },
  },
  { stationId: 'LAKE', metadata: { stationLongName: 'Lake in the Clouds', stationDecommissionDate: '2024-01-01T00:00:00Z' }, latest: null },
  { stationId: 'CG45', metadata: { stationLongName: 'Cog 4500', elevationMasl: 1350, stationDecommissionDate: null }, latest: null },
]);

test('wind in knots and metres per second becomes mph, temperature becomes °F', () => {
  const [summit, cannon] = parseMesonetLatest(FEED);
  assert.equal(summit.id, 'SUMT');
  assert.equal(summit.tempF, 30.2);
  assert.equal(summit.windMph, 47.5); // 41.3 kt, the first sensor that passed quality control
  assert.equal(summit.gustMph, 53.3);
  assert.equal(summit.elevationFt, 6309);
  assert.equal(cannon.windMph, 13.9);
  assert.equal(cannon.gustMph, null);
});

test('a sensor that failed quality control is never used', () => {
  const [summit] = parseMesonetLatest(FEED);
  assert.notEqual(summit.windMph, 46.0); // 40 kt was flagged
});

test('decommissioned stations are dropped and a station with no reading stays with nulls', () => {
  const stations = parseMesonetLatest(FEED);
  assert.equal(stations.some((s) => s.id === 'LAKE'), false);
  const cog = stations.find((s) => s.id === 'CG45');
  assert.equal(cog?.tempF, null);
  assert.equal(cog?.observedAt, null);
});

test('anything other than a list is an error, not an empty feed', () => {
  assert.throws(() => parseMesonetLatest('{"error":"nope"}'));
});

test('every configured mesonet station has a name and a known tag', () => {
  const configs = mesonetStationConfigs();
  assert.ok(configs.length >= 25);
  for (const config of configs) {
    assert.ok(config.name.length > 0, config.stationId);
    assert.ok(['Summit', 'Mountainside', 'Weather station'].includes(config.tag), config.stationId);
  }
  assert.equal(configs.find((c) => c.stationId === 'SUMT')?.tag, 'Summit');
});

test('snow depth arrives in millimetres and becomes inches; no sensor means null', () => {
  const feed = JSON.stringify([
    {
      stationId: 'HEAD',
      metadata: { stationLongName: 'Tuckerman Headwall', elevationMasl: 1597, stationDecommissionDate: null },
      latest: { date: '2026-11-30T15:45:00Z', measurements: [{ measurement_key: 'snow_depth', unitSymbol: 'mm', sensors: [{ value: 37.6, qa_flag: 0 }] }] },
    },
    {
      stationId: 'CANN',
      metadata: { stationLongName: 'Cannon Mountain', elevationMasl: 1232, stationDecommissionDate: null },
      latest: { date: '2026-11-30T15:45:00Z', measurements: [{ measurement_key: 'air_temperature', unitSymbol: 'degC', sensors: [{ value: 2, qa_flag: 0 }] }] },
    },
  ]);
  const [head, cann] = parseMesonetLatest(feed);
  assert.equal(head.snowDepthIn, 1.5);
  assert.equal(cann.snowDepthIn, null);
});
