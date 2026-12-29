import assert from 'node:assert/strict';
import test from 'node:test';
import { parseIemLsrSnowGeoJson } from '@/lib/mountain-weather/parse/iem-lsr';
import { localSnowReports } from '@/lib/mountain-weather/local-snow-reports';

const fixture = {
  type: 'FeatureCollection',
  features: [
    {
      id: 'ny-1',
      properties: {
        typetext: 'Heavy Snow',
        valid: '2025-11-10T12:00:00Z',
        city: 'Keene',
        county: 'Essex',
        state: 'NY',
        magnitude: 6,
        unit: 'in',
      },
      geometry: { coordinates: [-73.9, 44.2] },
    },
    {
      id: 'co-1',
      properties: {
        typetext: 'Snow',
        valid: '2025-11-10T11:00:00Z',
        city: 'Denver',
        county: 'Denver',
        state: 'CO',
        magnitude: 4,
        unit: 'in',
      },
      geometry: { coordinates: [-104.9, 39.7] },
    },
    {
      id: 'pa-1',
      properties: {
        typetext: 'Snow',
        valid: '2025-11-10T10:00:00Z',
        city: 'Seven Springs',
        county: 'Somerset',
        state: 'PA',
        magnitude: 3,
        unit: 'in',
      },
      geometry: { coordinates: [-79.3, 40.02] },
    },
    {
      id: 'vt-1',
      properties: {
        typetext: 'Light Snow',
        valid: '2025-11-09T18:00:00Z',
        city: 'Stowe',
        county: 'Lamoille',
        state: 'VT',
        magnitude: 2,
        unit: 'in',
      },
      geometry: { coordinates: [-72.7, 44.5] },
    },
  ],
};

test('parseIemLsrSnowGeoJson drops out-of-region LSR states', () => {
  const rows = parseIemLsrSnowGeoJson(JSON.stringify(fixture));
  assert.equal(rows.length, 3);
  assert.ok(rows.every((r) => ['NY', 'VT', 'PA'].includes(r.state ?? '')));
  assert.equal(rows.some((r) => r.state === 'CO'), false);
  assert.equal(rows.some((r) => r.state === 'PA'), true);
});

test('place reports exclude distant events and duplicate IDs while retaining nearby events', () => {
  const near = { id: 'one', valid: '2026-11-15T12:00:00Z', city: 'Keene', county: 'Essex', state: 'NY', lat: 44.2, lon: -73.9, magnitude: 6, unit: 'in', remark: null };
  const rows = localSnowReports([
    { ...near, id: 'other-feed-id' },
    { ...near, lat: 42.6, lon: -75.1, city: 'Otsego' },
    near,
    { ...near, id: 'bad-coordinates', lat: 999 },
    { ...near, id: 'old', valid: '2026-10-01T12:00:00Z' },
  ], { lat: 44.1, lng: -73.9 }, Date.parse('2026-11-16T12:00:00Z'));
  assert.equal(rows.length, 1);
  assert.equal(rows[0].city, 'Keene');
  assert.ok((rows[0].distanceMi ?? Infinity) < 35);
  assert.deepEqual(localSnowReports([], { lat: 44.1, lng: -73.9 }), []);
});

test('a corrected report replaces the original, and a retraction drops both', () => {
  // The Dec 17, 2026 Katahdin reports: 13 in was logged at the wrong spot, zeroed there, then sent for the right one.
  const feature = (city: string, magnitude: string, product_id: string, remark: string, typetext = 'SNOW') => ({
    properties: { typetext, valid: '2026-12-17T17:30:00Z', city, county: 'Piscataquis', state: 'ME', magnitude, unit: 'inch', remark, product_id },
    geometry: { coordinates: city.includes('Carry') ? [-69.58, 45.92] : [-68.89, 45.78] },
  });
  const parse = (features: unknown[]) =>
    parseIemLsrSnowGeoJson(JSON.stringify({ features })).map((r) => [r.city, r.magnitude]);
  const original = feature('9 S Mount Katahdin', '13', '202612171951-KCAR', '&&');
  const retraction = feature('9 S Mount Katahdin', '0.0001', '202612172029-KCAR', 'Correction to previous report.');
  const moved = feature('4 NE North East Carry', '13', '202612172030-KCAR', '&&');
  const damage = feature('Caribou', '', '202612172031-KCAR', 'Tree down.', 'SNOW/ICE DAMAGE');
  assert.deepEqual(parse([retraction, moved, original, damage]), [['4 NE North East Carry', 13]]);
  assert.deepEqual(parse([original, feature('9 S Mount Katahdin', '3', '202612172029-KCAR', 'Corrected amount.')]), [['9 S Mount Katahdin', 3]]);
  assert.deepEqual(parse([feature('9 S Mount Katahdin', '0.0001', '202612172029-KCAR', '&&')]), [['9 S Mount Katahdin', 0.0001]]);
});

test('place reports are the latest snowfall only, nearest first, each spot once', () => {
  const at = (id: string, valid: string, lat: number) => ({ id, valid, city: id, county: null, state: 'VT', lat, lon: -72.81, magnitude: 4, unit: 'inch', remark: null });
  const rows = localSnowReports([
    at('far-newest', '2026-12-29T17:00:00Z', 44.8),
    at('near', '2026-12-29T12:00:00Z', 44.58),
    at('near-earlier', '2026-12-29T02:00:00Z', 44.58),
    at('nearest-old-storm', '2026-12-21T12:00:00Z', 44.55),
  ], { lat: 44.5437, lng: -72.8143 }, Date.parse('2026-12-29T21:00:00Z'));
  assert.deepEqual(rows.map((r) => r.id), ['near', 'far-newest']);
});
