import assert from 'node:assert/strict';
import test from 'node:test';
import { parseNysMesonetCsv } from './nys-mesonet';

const CSV = [
  'station,datetime,latitude [degrees_north],longitude [degrees_west],elevation [m],relative_humidity [%],temperature_2m [degC],temperature_9m [degC],solar_insolation [watt/m**2],station_pressure [mbar],wind_speed [m/s],wind_maximum [m/s],wind_direction [degrees]',
  'WFMB,20261130T181000,44.39323,73.85883,614.6,92,3.5,3.4,18,927.91,2.79,7.96,253.9',
].join('\n');

test('a Mesonet row becomes °F, mph and an ISO time', () => {
  const reading = parseNysMesonetCsv(CSV);
  assert.equal(reading.id, 'WFMB');
  assert.equal(reading.tempF, 38.3);
  assert.equal(reading.windMph, 6.2);
  assert.equal(reading.gustMph, 17.8);
  assert.equal(reading.elevationFt, 2016);
  assert.equal(reading.observedAt, '2026-11-30T18:10:00Z');
});

test('blank cells are nulls, not zeros', () => {
  const reading = parseNysMesonetCsv(CSV.replace('3.5,3.4', ',3.4').replace('2.79,7.96', ',7.96'));
  assert.equal(reading.tempF, null);
  assert.equal(reading.windMph, null);
  assert.equal(reading.gustMph, 17.8);
});

test('a header with no data row is an error, not an empty reading', () => {
  assert.throws(() => parseNysMesonetCsv(CSV.split('\n')[0]));
});

test('NYS Mesonet snow depth is read in inches, and a blank is null, not zero', () => {
  const header = 'station,datetime,elevation [m],temperature_2m [degC],snow_depth [in]';
  assert.equal(parseNysMesonetCsv(`${header}\nTANN,20261130T181000,711,3.5,4.5`).snowDepthIn, 4.5);
  assert.equal(parseNysMesonetCsv(`${header}\nTANN,20261130T181000,711,3.5,0`).snowDepthIn, 0);
  assert.equal(parseNysMesonetCsv(`${header}\nTANN,20261130T181000,711,3.5,`).snowDepthIn, null);
});
