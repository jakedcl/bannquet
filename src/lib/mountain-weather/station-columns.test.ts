import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { columnsFromNws, columnsFromParsed, EXTRA_COLUMNS, formatColumnValue } from './station-columns';
import { parseStationResponse } from './station-fields';
import type { NwsStationField } from './mansfield-types';

const read = (name: string) => readFileSync(new URL(`./fixtures/stations/${name}`, import.meta.url), 'utf8');
const field = (key: string, value: number | null, unit: string | null): NwsStationField => ({ key, label: key, value, unit, qualityControl: null, qcFailed: false });

test('MW Mesonet summit: pressure is converted from millibars, humidity and direction come from the first good sensor', () => {
  const parsed = parseStationResponse('MWO', read('mwo-sumt.json'));
  const mb = parsed.fields.find((f) => f.sourceKey === 'barometric_pressure')!;
  const columns = columnsFromParsed('MWO', parsed.fields);
  assert.equal(columns.pressure, Math.round(((mb.value as number) * 0.02953) * 100) / 100);
  assert.equal(columns.humidity, parsed.fields.find((f) => f.sourceKey === 'relative_humidity')!.value);
  assert.equal(columns.windDir, parsed.fields.find((f) => f.sourceKey === 'wind_direction')!.value);
});

test('NY Mesonet: soil is read at 5 cm, and the day total is labelled as its own day, not compared elsewhere', () => {
  const columns = columnsFromParsed('NYSM', parseStationResponse('NYSM', read('nysm-tann.csv')).fields);
  const parsed = parseStationResponse('NYSM', read('nysm-tann.csv'));
  assert.equal(columns.soilTemp, parsed.fields.find((f) => f.sourceKey === 'soil_temperature_5cm')!.value);
  assert.equal(columns.soilMoisture, parsed.fields.find((f) => f.sourceKey === 'soil_moisture_5cm')!.value);
  assert.equal(columns.precipDay, parsed.fields.find((f) => f.sourceKey === 'precip_since_00Z')!.value);
});

test('the MW Mesonet precipitation accumulation is left out, since it has no stated start', () => {
  const columns = columnsFromParsed('MWO', parseStationResponse('MWO', read('mwo-cann.json')).fields);
  assert.equal(columns.precipDay, undefined);
});

test('observers fill high, low, snowfall and precipitation from their own report', () => {
  const row = (JSON.parse(read('coop-currents.json')) as { data: Array<Record<string, unknown>> }).data.find((r) => r.station === 'GHMN3')!;
  const columns = columnsFromParsed('OBSERVER', parseStationResponse('OBSERVER', JSON.stringify(row)).fields);
  assert.equal(columns.highDay, 46);
  assert.equal(columns.lowDay, 31);
  assert.equal(columns.snowfallDay, 0);
  assert.equal(columns.precipDay, 0.02);
});

test('Saddleback: today’s high and low are read, and the barometer is not guessed into either pressure column', () => {
  const columns = columnsFromParsed('WEATHERLINK', parseStationResponse('WEATHERLINK', read('weatherlink-summit.json')).fields);
  assert.equal(typeof columns.highDay, 'number');
  assert.equal(typeof columns.lowDay, 'number');
  assert.equal(columns.pressure, undefined);
  assert.equal(columns.pressureSeaLevel, undefined);
});

test('NWS units are converted, never calculated: Pa to inHg, °C to °F, metres to miles, mm to inches', () => {
  const columns = columnsFromNws([
    field('barometricPressure', 101325, 'Pa'),
    field('seaLevelPressure', 101325, 'Pa'),
    field('dewpoint', 0, '°C'),
    field('visibility', 16093.44, 'm'),
    field('precipitationLastHour', 2.54, 'mm'),
    field('relativeHumidity', 72.4, '%'),
    field('windDirection', 340, '°'),
  ]);
  assert.equal(columns.pressure, 29.92);
  assert.equal(columns.pressureSeaLevel, 29.92);
  assert.equal(columns.dewPoint, 32);
  assert.equal(columns.visibility, 10);
  assert.equal(columns.precipHour, 0.1);
  assert.equal(columns.humidity, 72);
  assert.equal(columns.windDir, 340);
});

test('a failed or missing NWS value leaves its column empty', () => {
  const columns = columnsFromNws([{ ...field('relativeHumidity', 50, '%'), qcFailed: true }, field('dewpoint', null, '°C')]);
  assert.deepEqual(columns, {});
});

test('every extra column has a header, a short header and a note, and blanks show as a dash', () => {
  for (const def of EXTRA_COLUMNS) {
    assert.ok(def.header && def.shortHeader && def.note.length > 10, def.id);
  }
  assert.equal(new Set(EXTRA_COLUMNS.map((c) => c.id)).size, EXTRA_COLUMNS.length);
  assert.equal(formatColumnValue('humidity', undefined), '—');
  assert.equal(formatColumnValue('pressure', 29.9234), '29.92');
  assert.equal(formatColumnValue('soilMoisture', 0.274), '0.27');
});
