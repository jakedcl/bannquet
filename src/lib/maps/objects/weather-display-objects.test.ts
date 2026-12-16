import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { MapObject } from '@/lib/maps/objects/types';
import { prepareWeatherMapDisplayObjects } from '@/lib/maps/objects/weather-display-objects';

const station: MapObject = {
  id: 'KSLK',
  type: 'weather-station',
  name: 'Saranac Lake',
  locationKind: 'point',
  geometry: { kind: 'point', lng: -74.13, lat: 44.33 },
  parentPlaceId: null,
  source: 'NWS',
  link: '/weather/stations/KSLK',
  status: 'station:weather',
  linkOnly: false,
  updatedAt: null,
};

const observation: MapObject = {
  id: 'obs:KSLK',
  type: 'weather-observation',
  name: 'Saranac Lake',
  locationKind: 'point',
  geometry: { kind: 'point', lng: -74.13, lat: 44.33 },
  parentPlaceId: null,
  source: 'NWS',
  link: '/weather/stations/KSLK',
  status: '32° · wind 5 · 12m ago',
  linkOnly: false,
  updatedAt: null,
};

test('stations on merges live observation into the station pin', () => {
  const enabled = new Set(['stations']);
  const out = prepareWeatherMapDisplayObjects([station, observation], enabled);
  assert.equal(out.length, 1);
  assert.equal(out[0]?.type, 'weather-station');
  assert.equal(out[0]?.liveDetail, '32° · wind 5 · 12m ago');
});

test('observations on without stations keeps observation pin', () => {
  const enabled = new Set(['observations']);
  const out = prepareWeatherMapDisplayObjects([station, observation], enabled);
  assert.equal(out.filter((o) => o.type === 'weather-observation').length, 1);
});