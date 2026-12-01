import assert from 'node:assert/strict';
import test from 'node:test';
import {
  boundStationIds,
  nwsStations,
  describeStation,
  isExcludedStation,
  nysMesonetStationConfigs,
  unnamedStations,
} from '@/lib/mountain-weather/stations';

test('every bound station is named or excluded, so none is shown under a raw NWS name', () => {
  assert.deepEqual(unnamedStations(), []);
});

test('river and lake gauges are not weather stations on the Stations page', () => {
  for (const id of ['PHCN6', 'MTRN6', 'CHIN6', 'BIGN6', 'LMTN6', 'BLTN3', 'WRSV1', 'OSLN3']) {
    assert.ok(isExcludedStation(id), `${id} should be excluded`);
    assert.ok(!nwsStations().some((s) => s.stationId === id), `${id} should not be listed`);
  }
});

test('exactly the two NWS summit stations are tagged Summit', () => {
  const summits = nwsStations().filter((s) => s.tag === 'Summit').map((s) => s.name).sort();
  assert.deepEqual(summits, ['Mount Mansfield', 'Mount Washington (NWS station)']);
});

test('names are towns or the mountain itself, never an airport or a peak a station merely serves', () => {
  for (const station of nwsStations()) {
    assert.ok(!/airport/i.test(station.name), `${station.stationId} named ${station.name}`);
    assert.ok(station.name === station.name.trim() && station.name.length > 2, station.stationId);
  }
  const whitefield = nwsStations().find((s) => s.stationId === 'KHIE');
  assert.equal(whitefield?.name, 'Whitefield');
  assert.equal(nwsStations().find((s) => s.stationId === 'KSLK')?.name, 'Saranac Lake');
});

test('names are unique, so two stations are never shown as the same place', () => {
  const names = nwsStations().map((s) => s.name);
  assert.equal(new Set(names).size, names.length);
});

test('a station is described by what it is and how high it sits', () => {
  assert.equal(describeStation({ name: 'Saranac Lake', tag: 'Airport', elevationFt: 1663 }), 'Saranac Lake · airport, 1,663 ft');
  assert.equal(describeStation({ name: 'Elmore', tag: 'Weather station', elevationFt: null }), 'Elmore · weather station');
});

test('bound stations are all accounted for', () => {
  const bound = new Set(boundStationIds());
  const fromBindings = nwsStations().filter((station) => bound.has(station.stationId));
  assert.equal(fromBindings.length + boundStationIds().filter(isExcludedStation).length, boundStationIds().length);
});

test('NYS Mesonet stations are named, tagged and none claims to be a summit', () => {
  const configs = nysMesonetStationConfigs();
  assert.ok(configs.length >= 18);
  assert.ok(configs.some((c) => c.stationId === 'WFMB'));
  for (const config of configs) {
    assert.match(config.stationId, /^[A-Z]{4}$/);
    assert.ok(config.name.length > 2, config.stationId);
    assert.notEqual(config.tag, 'Summit', config.stationId);
  }
});
