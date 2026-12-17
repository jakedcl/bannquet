import assert from 'node:assert/strict';
import test from 'node:test';
import { parseStationsView, riverStationRows, riverToAll, tideStationRows, tideToAll } from './water-stations';
import type { GaugeView } from '@/lib/fishing/readings';

const gauge = (over: Partial<GaugeView>): GaugeView => ({
  site: '01362500', name: 'Esopus Creek at Coldbrook NY', region: 'Catskills', county: null, state: 'NY', lat: 42, lon: -74,
  flow: '320 cfs', flowNote: null, trend: null, height: '2.1 ft', heightNote: null, temp: null, tempNote: null,
  flowState: 'value', heightState: 'value', tempState: 'not-measured', updatedAt: '2026-12-10T12:00:00Z', tempAt: null,
  status: null, usgsHref: 'https://example.test/usgs', ...over,
});

test('view parameter falls back to weather', () => {
  assert.equal(parseStationsView('rivers'), 'rivers');
  assert.equal(parseStationsView(['tides']), 'tides');
  assert.equal(parseStationsView('nope'), 'weather');
  assert.equal(parseStationsView(undefined), 'weather');
  assert.equal(parseStationsView('snow'), 'weather');
});

test('a river row keeps the gauge text and works out only its age', () => {
  const now = Date.parse('2026-12-10T12:30:00Z');
  const [row] = riverStationRows([gauge({})], now);
  assert.equal(row.flow, '320 cfs');
  assert.equal(row.ageMinutes, 30);
  assert.equal(row.href, '/fishing/01362500');
  const all = riverToAll(row);
  assert.equal(all.kind, 'River');
  assert.equal(all.where, 'Water');
  assert.equal(all.main, '320 cfs');
});

test('a gauge with no flow shows height, then a dash', () => {
  const now = Date.now();
  assert.equal(riverToAll(riverStationRows([gauge({ flow: null })], now)[0]).main, '2.1 ft');
  assert.equal(riverToAll(riverStationRows([gauge({ flow: null, height: null })], now)[0]).main, '—');
});

test('only tide stations with a live instrument are stations', () => {
  const rows = tideStationRows();
  assert.ok(rows.length > 0 && rows.length < 100);
  assert.ok(rows.every((row) => row.instruments.length > 0));
  assert.equal(tideToAll(rows[0]).where, 'Water');
});
