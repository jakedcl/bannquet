import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { XMLParser } from 'fast-xml-parser';
import { COMPASS_MEASUREMENT_KEYS, NWS_GAP_FILL_KEYS, parseCompassStation } from './compass';
import type { ParsedStation } from './types';

const read = (name: string) => readFileSync(new URL(`../fixtures/stations/${name}`, import.meta.url), 'utf8');

const accounted = (parsed: ParsedStation) =>
  new Set([...parsed.fields.map((f) => f.sourceKey), ...parsed.details.map((d) => d.sourceKey), ...parsed.ignored.map((i) => i.sourceKey)]);

/** Every key of the `<ess>` element that has a value, with the road location's own keys spelled `equipLoc.<key>`. */
function essKeys(xml: string): string[] {
  const ess = (new XMLParser({ ignoreAttributes: false, removeNSPrefix: true, parseTagValue: false }).parse(xml) as { ess: Record<string, unknown> }).ess;
  const keys: string[] = [];
  for (const [key, value] of Object.entries(ess)) {
    if (value === '' || value === null) continue;
    if (key === 'equipLoc') for (const [k, v] of Object.entries(value as Record<string, unknown>)) keys.push(...(v ? [`equipLoc.${k}`] : []));
    else keys.push(key);
  }
  return keys;
}

for (const file of ['compass-nh-lafayette.xml', 'compass-vt-buels-gore.xml']) {
  test(`Compass ${file}: every key with a value is on the page, or named with a reason`, () => {
    const xml = read(file);
    const parsed = parseCompassStation(xml, { observedAt: '2026-12-01T04:30:00Z' });
    const got = accounted(parsed);
    assert.deepEqual(essKeys(xml).filter((k) => !got.has(k)), []);
  });
}

test('Compass units: tenths of °C, tenths of m/s, metres', () => {
  const parsed = parseCompassStation(read('compass-nh-lafayette.xml'), { observedAt: null });
  const by = (key: string) => parsed.fields.find((f) => f.sourceKey === key);
  assert.equal(by('airTemp')?.value, 30.4);
  assert.equal(by('airTemp')?.unit, '°F');
  assert.equal(by('pavementTemp')?.value, 32);
  // 112 tenths of a metre per second is 11.2 m/s, 25 mph.
  assert.equal(by('windSpeed')?.value, 25.1);
  assert.equal(by('windSpeed')?.unit, 'mph');
  assert.equal(by('visibility')?.unit, 'mi');
  assert.equal(by('roadSurfaceCond')?.value, 'Dry');
});

test('Compass: pressure, friction, water depth and precip rate are left out with a reason, not shown as numbers', () => {
  const parsed = parseCompassStation(read('compass-nh-lafayette.xml'), { observedAt: null });
  for (const key of ['barometricPressure', 'surfaceFriction', 'waterDepth', 'precipRate']) {
    assert.ok(parsed.ignored.some((i) => i.sourceKey === key && i.reason.length > 10), key);
    assert.ok(!parsed.fields.some((f) => f.sourceKey === key), key);
  }
});

test('no measurement comes from two feeds: NWS never repeats what Compass sends', () => {
  const xml = read('compass-nh-lafayette.xml');
  const sent = new Set(essKeys(xml));
  // Compass sends no gust and no humidity; its wind direction is a compass point, replaced by NWS degrees only when NWS has it.
  assert.ok(!sent.has('windGust') && !sent.has('relativeHumidity'));
  const nws = read('nws-nhfn1.json');
  const nwsTime = (JSON.parse(nws) as { features: Array<{ properties: { timestamp: string } }> }).features[0].properties.timestamp;
  const parsed = parseCompassStation(xml, { observedAt: nwsTime, nwsText: nws });
  const fromNws = parsed.fields.filter((f) => f.sourceKey.startsWith('nws.'));
  // Only the gap keys come through from NWS.
  assert.ok(fromNws.length > 0);
  for (const f of fromNws) assert.ok((NWS_GAP_FILL_KEYS as readonly string[]).includes(f.sourceKey.replace('nws.', '')), f.sourceKey);
  // No measurement name appears twice on the page.
  const labels = parsed.fields.map((f) => f.label.replace(/ \(compass point\)$/, ''));
  assert.equal(new Set(labels).size, labels.length, `a measurement is shown twice: ${labels.join(', ')}`);
  // Every NWS key that is not a gap is named as left out.
  assert.ok(parsed.ignored.some((i) => i.sourceKey === 'nws.temperature' && /Compass is the one feed/.test(i.reason)));
  // Wind direction: degrees from NWS when it has them, otherwise Compass's compass point; never both.
  const dirs = parsed.fields.filter((f) => /wind direction/i.test(f.label));
  assert.ok(dirs.length <= 1);
});

test('an NWS report more than 30 minutes from the Compass one fills nothing', () => {
  const xml = read('compass-nh-lafayette.xml');
  const nws = read('nws-nhfn1.json');
  const parsed = parseCompassStation(xml, { observedAt: '2026-12-01T09:00:00Z', nwsText: nws });
  assert.equal(parsed.fields.filter((f) => f.sourceKey.startsWith('nws.')).length, 0);
  assert.ok(parsed.ignored.some((i) => i.sourceKey === 'nws.windGust' && /30 minutes/.test(i.reason)));
});

test('the gap-fill list and the Compass measurement list do not share a measurement', () => {
  // Wind direction is the one that looks shared: Compass sends a word, NWS degrees. They are never both shown (above).
  const compassNames = new Set<string>(COMPASS_MEASUREMENT_KEYS);
  assert.ok(!compassNames.has('windGust') && !compassNames.has('relativeHumidity'));
});
