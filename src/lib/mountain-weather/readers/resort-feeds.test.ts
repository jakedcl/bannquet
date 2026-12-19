import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { parseAmbientPublic } from './ambient-public';
import { killingtonBlock, parseKillington } from './killington-report';
import { parseKillingtonStation } from '../station-fields/killington';
import { killingtonStationConfigs, ambientStationConfigs } from '../stations';
import { findWebcam } from '../webcams.server';
import { extremeStatsFromStations, type ExtremeStation } from '../../weather-extremes';

const fixture = (name: string) => readFileSync(new URL(`../fixtures/stations/${name}`, import.meta.url), 'utf8');

test('Ambient public device becomes a dated reading in °F and mph', () => {
  const reading = parseAmbientPublic(fixture('ambient-mrg-midstation.json'));
  assert.match(reading.ownerName ?? '', /Midstation/);
  assert.ok(reading.observedAt && !Number.isNaN(Date.parse(reading.observedAt)));
  assert.equal(typeof reading.tempF, 'number');
  assert.equal(typeof reading.windMph, 'number');
});

test('an empty Ambient response is an error, not an empty reading', () => {
  assert.throws(() => parseAmbientPublic(JSON.stringify({ total: 0, data: [] })));
  assert.throws(() => parseAmbientPublic(JSON.stringify({ error: 'apiKey-missing' })));
});

test('Killington: three sensors with name, elevation and temperature', () => {
  const sensors = parseKillington(fixture('killington-sensors.html'));
  assert.deepEqual(
    sensors.map((s) => s.name),
    ['Killington Peak', 'K-1 Lodge', 'Bear Mountain'],
  );
  assert.equal(sensors[0].elevationFt, 4241);
  assert.equal(typeof sensors[0].tempF, 'number');
});

test('Killington: a page without the temperature block is an error', () => {
  assert.throws(() => killingtonBlock('<html><body>no sensors here</body></html>'));
  assert.throws(() => parseKillington('<section class="dor-sensors"></section>'));
});

test('Killington station page: every part of the sensor entry is accounted for, and it has no time', () => {
  const block = fixture('killington-sensors.html');
  const parsed = parseKillingtonStation(block, 'Killington Peak');
  assert.equal(parsed.observedAt, null);
  const keys = new Set([...parsed.fields.map((f) => f.sourceKey), ...parsed.details.map((d) => d.sourceKey)]);
  for (const key of ['dor-sensor-name', 'dor-sensor-elevation', 'dor-sensor-temp']) assert.ok(keys.has(key), key);
  assert.throws(() => parseKillingtonStation(block, 'Nowhere Peak'));
});

test('configured Killington sensors match what the resort page lists', () => {
  const listed = parseKillington(fixture('killington-sensors.html')).map((s) => s.name);
  for (const config of killingtonStationConfigs()) assert.ok(listed.includes(config.resortName), config.resortName);
});

test('Sugarbush snow stake webcams embed YouTube and Mad River Glen has its three stations', async () => {
  const summit = await findWebcam('sugarbush-summit-stake');
  assert.ok(summit);
  assert.match(summit.about, /snow stake/i);
  assert.equal(summit.presentation, 'embed-iframe');
  assert.match(summit.embedUrl ?? '', /gWPiruOopeE/);
  assert.equal(ambientStationConfigs().length, 3);
});

test('a reading with no time stamp never reaches the headline numbers', () => {
  const base = { tag: 'Summit' as const, state: 'VT', elevationFt: 4241, windGust: null, windSpeed: 5 };
  const undated: ExtremeStation = { ...base, stationId: 'KILL-PEAK', name: 'Killington Peak', temperature: 99, windChill: -40, ageMinutes: null, undated: true };
  const dated: ExtremeStation = { ...base, stationId: 'KSLK', name: 'Saranac Lake', tag: 'Airport', temperature: 30, windChill: 25, ageMinutes: 10 };
  const stats = extremeStatsFromStations([undated, dated]);
  for (const stat of stats) assert.match(stat.location, /Saranac Lake/);
  assert.deepEqual(extremeStatsFromStations([undated]), []);
});

import { parseCoopCurrents } from './coop-observers';
import { observerStationConfigs } from '../stations';

test('observer rows become dated reports, and blanks stay null rather than zero', () => {
  const reports = parseCoopCurrents(fixture('coop-currents.json'));
  const mansfield = reports.find((r) => r.station === 'MMNV1');
  assert.equal(mansfield?.snowDepthIn, 8);
  assert.equal(mansfield?.snowfallIn, null);
  assert.ok(mansfield?.observedAt?.startsWith('2026-11-29'));
  assert.equal(reports.find((r) => r.station === 'NBLN6')?.snowDepthIn, null);
  assert.equal(reports.find((r) => r.station === 'CCON6')?.snowDepthIn, 0);
});

test('an observer response with no data list is an error', () => {
  assert.throws(() => parseCoopCurrents(JSON.stringify({ error: 'bad network' })));
});

test('the observer list: unique COOP- ids, a state-matching network, names that say observer', () => {
  const configs = observerStationConfigs();
  assert.equal(configs.length, 47);
  assert.equal(new Set(configs.map((c) => c.stationId)).size, configs.length);
  for (const c of configs) {
    assert.equal(c.stationId, `COOP-${c.coopId}`);
    assert.equal(c.network, `${c.state}_COOP`);
    assert.match(c.name, /\(observer\)$|\(observer, /);
    assert.notEqual(c.tag, 'Camera');
  }
});

test('an observer report never joins the live headline numbers; it gets its own line', () => {
  const obs: ExtremeStation = { stationId: 'COOP-MMNV1', name: 'Mount Mansfield summit (observer)', tag: 'Summit', state: 'VT', elevationFt: 3944, temperature: null, windChill: null, windSpeed: null, windGust: null, snowDepthIn: 8, observer: true, ageMinutes: 600, stale: false };
  const live: ExtremeStation = { stationId: 'KSLK', name: 'Saranac Lake', tag: 'Airport', state: 'NY', elevationFt: 1663, temperature: 30, windChill: 25, windSpeed: 5, windGust: null, ageMinutes: 10 };
  const stats = extremeStatsFromStations([live, obs]);
  assert.equal(stats.filter((s) => /Mansfield/.test(s.location)).length, 1);
  assert.equal(stats.find((s) => /Mansfield/.test(s.location))?.label, 'DEEPEST SNOW, OBSERVER REPORT');
  assert.equal(stats.find((s) => s.label === 'HIGHEST WIND')?.stationId, 'KSLK');
  // No snow reported, or an old report: no observer line at all.
  assert.equal(extremeStatsFromStations([live, { ...obs, snowDepthIn: 0 }]).some((s) => /OBSERVER/.test(s.label)), false);
  assert.equal(extremeStatsFromStations([live, { ...obs, stale: true }]).some((s) => /OBSERVER/.test(s.label)), false);
});
