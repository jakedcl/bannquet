import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { parseStationResponse, type ParsedStation } from './index';

const read = (name: string) => readFileSync(new URL(`../fixtures/stations/${name}`, import.meta.url), 'utf8');

/** Every response key that must be accounted for: shown as a field or detail, or listed as ignored with a reason. */
function accountedFor(parsed: ParsedStation): Set<string> {
  return new Set([
    ...parsed.fields.map((f) => f.sourceKey),
    ...parsed.details.map((d) => d.sourceKey),
    ...parsed.ignored.map((i) => i.sourceKey),
  ]);
}

function assertNothingDropped(parsed: ParsedStation, expected: string[], source: string) {
  const got = accountedFor(parsed);
  const missing = expected.filter((key) => !got.has(key));
  assert.deepEqual(missing, [], `${source}: keys in the response that no field, detail or ignore entry covers`);
}

const has = (v: unknown) => v !== null && v !== undefined && v !== '' && !(Array.isArray(v) && v.length === 0);

// ---- NWS
test('NWS: every key with a value in the newest report is on the page', () => {
  const obs = JSON.parse(read('nws-kmwn.json')) as { features: Array<{ properties: Record<string, unknown> }> };
  const newest = obs.features[0].properties;
  const expected = Object.entries(newest)
    .filter(([key, v]) => {
      if (key === 'timestamp') return false;
      if (v && typeof v === 'object' && !Array.isArray(v) && 'unitCode' in v) return has((v as { value?: unknown }).value);
      return has(v);
    })
    .map(([key]) => key);
  const meta = (JSON.parse(read('nws-kmwn-meta.json')) as { properties: Record<string, unknown> }).properties;
  const parsed = parseStationResponse('NWS', read('nws-kmwn.json'), read('nws-kmwn-meta.json'));
  assertNothingDropped(parsed, [...expected, ...Object.keys(meta).map((k) => `meta.${k}`)], 'NWS');
  assert.ok(parsed.observedAt);
});

test('NWS: units are converted and the primary readings are marked', () => {
  const parsed = parseStationResponse('NWS', read('nws-kmwn.json'));
  const temp = parsed.fields.find((f) => f.sourceKey === 'temperature');
  if (temp) {
    assert.equal(temp.unit, '°F');
    assert.equal(temp.primary, true);
  }
  assert.ok(parsed.fields.every((f) => f.unit !== 'degC'));
});

test('NWS: a property nobody planned for still appears, under Other readings', () => {
  const obs = JSON.parse(read('nws-kmwn.json'));
  obs.features[0].properties.ceilingHeightRadar = { unitCode: 'wmoUnit:m', value: 1200, qualityControl: 'V' };
  const parsed = parseStationResponse('NWS', JSON.stringify(obs));
  const found = parsed.fields.find((f) => f.sourceKey === 'ceilingHeightRadar');
  assert.ok(found, 'unknown property was dropped');
  assert.equal(found?.group, 'other');
  assert.equal(found?.label, 'Ceiling height radar');
});

// ---- Mount Washington Observatory mesonet
for (const file of ['mwo-sumt.json', 'mwo-cann.json']) {
  test(`MWO ${file}: every measurement and metadata key is on the page`, () => {
    const doc = JSON.parse(read(file)) as {
      metadata: Record<string, unknown>;
      latest: { measurements: Array<{ measurement_key: string; sensors: Array<{ value: unknown }> }> };
    };
    const expected = [
      ...Object.entries(doc.metadata).filter(([, v]) => has(v)).map(([k]) => `metadata.${k}`),
      ...doc.latest.measurements.filter((m) => m.sensors.some((s) => typeof s.value === 'number')).map((m) => m.measurement_key),
      'stationId',
    ];
    assertNothingDropped(parseStationResponse('MWO', read(file)), expected, 'MWO');
  });
}

test('MWO: the summit shows all its wind sensors and marks the first good one primary', () => {
  const parsed = parseStationResponse('MWO', read('mwo-sumt.json'));
  const wind = parsed.fields.filter((f) => f.sourceKey === 'wind_speed');
  assert.ok(wind.length >= 2, 'several anemometers expected at the summit');
  assert.equal(wind.filter((f) => f.primary).length, 1);
  assert.equal(wind[0].unit, 'mph');
});

test('MWO: a measurement nobody planned for still appears', () => {
  const doc = JSON.parse(read('mwo-cann.json'));
  doc.latest.measurements.push({ measurement_key: 'lightning_strikes', measurement_name: 'Lightning strikes', unitSymbol: 'count', sensors: [{ value: 3, qa_flag: 0 }] });
  const parsed = parseStationResponse('MWO', JSON.stringify(doc));
  const found = parsed.fields.find((f) => f.sourceKey === 'lightning_strikes');
  assert.equal(found?.group, 'other');
  assert.equal(found?.value, 3);
});

test('MWO: a sensor that failed quality control is shown and marked, not dropped', () => {
  const doc = JSON.parse(read('mwo-cann.json'));
  doc.latest.measurements[0].sensors[0].qa_flag = 2;
  const parsed = parseStationResponse('MWO', JSON.stringify(doc));
  assert.equal(parsed.fields.find((f) => f.sourceKey === doc.latest.measurements[0].measurement_key)?.qc, 'failed');
});

// ---- NY Mesonet
test('NYSM: every CSV column with a value, and every station-list property, is on the page', () => {
  const csv = read('nysm-tann.csv').split(/\r?\n/).filter(Boolean);
  const headers = csv[0].split(',').map((h) => h.replace(/\s*\[.*$/, '').trim());
  const cells = csv[csv.length - 1].split(',');
  const expected = headers.filter((h, i) => h !== 'datetime' && (cells[i] ?? '').trim() !== '');
  const meta = (JSON.parse(read('nysm-meta-tann.json')) as { properties: Record<string, unknown> }).properties;
  const metaKeys = Object.entries(meta).filter(([, v]) => has(v) || ['lat', 'lon'].includes('')).map(([k]) => `meta.${k}`);
  const parsed = parseStationResponse('NYSM', read('nysm-tann.csv'), read('nysm-meta-tann.json'));
  assertNothingDropped(parsed, [...expected, ...metaKeys, 'meta.lat', 'meta.lon'], 'NYSM');
  assert.match(parsed.observedAt ?? '', /^\d{4}-\d{2}-\d{2}T/);
});

test('NYSM: a CSV column nobody planned for still appears', () => {
  const lines = read('nysm-tann.csv').split(/\r?\n/).filter(Boolean);
  const withExtra = `${lines[0]},ozone [ppb]\n${lines[1]},41`;
  const parsed = parseStationResponse('NYSM', withExtra);
  const found = parsed.fields.find((f) => f.sourceKey === 'ozone');
  assert.equal(found?.value, 41);
  assert.equal(found?.unit, 'ppb');
  assert.equal(found?.group, 'other');
});

// ---- WeatherLink (Saddleback)
test('WeatherLink: every key with a value is on the page', () => {
  const doc = JSON.parse(read('weatherlink-summit.json')) as Record<string, unknown>;
  const expected = Object.entries(doc).filter(([, v]) => has(v)).map(([k]) => k);
  assertNothingDropped(parseStationResponse('WEATHERLINK', read('weatherlink-summit.json')), expected, 'WeatherLink');
});

test('WeatherLink: the daily gust is labeled as the day\'s strongest, with its time', () => {
  const parsed = parseStationResponse('WEATHERLINK', read('weatherlink-summit.json'));
  const gust = parsed.fields.find((f) => f.sourceKey === 'gust');
  assert.match(gust?.label ?? '', /strongest gust/i);
  assert.ok(gust?.observedAt);
});

test('WeatherLink: a key nobody planned for still appears', () => {
  const doc = JSON.parse(read('weatherlink-summit.json'));
  doc.uvIndex = 4.2;
  const parsed = parseStationResponse('WEATHERLINK', JSON.stringify(doc));
  assert.equal(parsed.fields.find((f) => f.sourceKey === 'uvIndex')?.group, 'other');
});

// ---- ASRC (synthetic: the feed has not been seen live)
test('ASRC: every key with a value is on the page, and "--" is left off', () => {
  const doc = JSON.parse(read('asrc-synthetic.json')) as Record<string, { value: unknown }>;
  const expected = Object.entries(doc).filter(([, v]) => has(v.value) && v.value !== '--').map(([k]) => k);
  const parsed = parseStationResponse('ASRC', read('asrc-synthetic.json'));
  assertNothingDropped(parsed, expected, 'ASRC');
  assert.equal(parsed.fields.some((f) => f.sourceKey === 'WindChill_F'), false);
  assert.ok(parsed.observedAt);
});

test('ASRC: a key nobody planned for still appears', () => {
  const doc = JSON.parse(read('asrc-synthetic.json'));
  doc.IceThickness_in = { value: '0.4', units: 'in' };
  const parsed = parseStationResponse('ASRC', JSON.stringify(doc));
  assert.equal(parsed.fields.find((f) => f.sourceKey === 'IceThickness_in')?.unit, 'in');
});

// ---- Ambient Weather (Mad River Glen)
for (const file of ['ambient-mrg-midstation.json', 'ambient-mrg-birdcage.json']) {
  test(`Ambient ${file}: every reading and every owner detail is on the page`, () => {
    const doc = JSON.parse(read(file)) as { data: Array<{ lastData: Record<string, unknown>; info: Record<string, unknown> }> };
    const last = doc.data[0].lastData;
    const expected = [
      ...Object.entries(last).filter(([, v]) => has(v)).map(([k]) => `lastData.${k}`),
      ...Object.entries(doc.data[0].info).filter(([, v]) => has(v) && k(v)).map(([key, v]) => (key === 'coords' ? 'info.coords.location' : `info.${key}`)),
    ];
    assertNothingDropped(parseStationResponse('AMBIENT', read(file)), expected, 'Ambient');
  });
}
function k(v: unknown) {
  return typeof v !== 'object' || v === null || 'location' in (v as object);
}

test('Ambient: the owner-listed elevation is labeled as not checked', () => {
  const parsed = parseStationResponse('AMBIENT', read('ambient-mrg-midstation.json'));
  const elevation = parsed.details.find((d) => d.sourceKey === 'info.coords.elevation');
  assert.match(elevation?.label ?? '', /not checked/i);
  assert.ok(parsed.fields.find((f) => f.sourceKey === 'lastData.tempf')?.primary);
});

test('Ambient: a reading nobody planned for still appears', () => {
  const doc = JSON.parse(read('ambient-mrg-birdcage.json'));
  doc.data[0].lastData.uv = 3;
  const parsed = parseStationResponse('AMBIENT', JSON.stringify(doc));
  assert.equal(parsed.fields.find((f) => f.sourceKey === 'lastData.uv')?.group, 'other');
});

// ---- NWS cooperative observers (IEM currents row)
test('Observer: every key with a value in each real row is on the page', () => {
  const doc = JSON.parse(read('coop-currents.json')) as { data: Array<Record<string, unknown>> };
  for (const row of doc.data) {
    const expected = Object.entries(row)
      .filter(([, v]) => has(v) && !(Array.isArray(v) && v.every((item) => !has(item))))
      .map(([key]) => key);
    assertNothingDropped(parseStationResponse('OBSERVER', JSON.stringify(row)), expected, `Observer ${String(row.station)}`);
  }
});

test('Observer: snow depth is the primary reading and the report time is the observer\'s', () => {
  const row = (JSON.parse(read('coop-currents.json')) as { data: Array<Record<string, unknown>> }).data.find((r) => r.station === 'MMNV1');
  const parsed = parseStationResponse('OBSERVER', JSON.stringify(row));
  const depth = parsed.fields.find((f) => f.sourceKey === 'snowd');
  assert.equal(depth?.value, 8);
  assert.equal(depth?.primary, true);
  assert.equal(parsed.observedAt, '2026-11-29T21:00:00.000Z');
  assert.ok(parsed.details.some((d) => /once a day/i.test(d.value)));
});

test('Observer: a field nobody planned for still appears', () => {
  const row = { station: 'X', name: 'X', utc_valid: '2026-11-30T12:00:00Z', ice_thickness: 4 };
  const parsed = parseStationResponse('OBSERVER', JSON.stringify(row));
  assert.equal(parsed.fields.find((f) => f.sourceKey === 'ice_thickness')?.group, 'other');
});


test('Observer: identical daily precipitation fields appear once, with distinct values preserved', () => {
  const precipKeys = (row: Record<string, unknown>) =>
    parseStationResponse('OBSERVER', JSON.stringify(row)).fields.map((f) => f.sourceKey);
  assert.deepEqual(precipKeys({ ob_pday: 0.24, pday: 0.24 }), ['pday']);
  assert.deepEqual(precipKeys({ ob_pday: 0.24, pday: 0.27 }), ['ob_pday', 'pday']);
  assert.deepEqual(precipKeys({ ob_pday: 0.24 }), ['ob_pday']);
});
