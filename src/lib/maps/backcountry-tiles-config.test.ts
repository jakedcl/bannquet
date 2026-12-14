import assert from 'node:assert/strict';
import test from 'node:test';
import {
  backcountryCountsUrl,
  backcountryPmtilesEnabled,
  backcountryPmtilesBaseUrl,
  backcountryPmtilesUrl,
} from './backcountry-tiles-config';

const env = process.env;

test.after(() => {
  process.env.NEXT_PUBLIC_BACKCOUNTRY_PMTILES_URL = env.NEXT_PUBLIC_BACKCOUNTRY_PMTILES_URL;
  process.env.NEXT_PUBLIC_BACKCOUNTRY_TILES_BASE_URL = env.NEXT_PUBLIC_BACKCOUNTRY_TILES_BASE_URL;
});

test('backcountry PMTiles flag is off without a public base URL', () => {
  delete process.env.NEXT_PUBLIC_BACKCOUNTRY_PMTILES_URL;
  delete process.env.NEXT_PUBLIC_BACKCOUNTRY_TILES_BASE_URL;
  assert.equal(backcountryPmtilesEnabled(), false);
});

test('backcountry PMTiles URLs are built from a base without trailing slash', () => {
  process.env.NEXT_PUBLIC_BACKCOUNTRY_PMTILES_URL = 'https://cdn.example.com/tiles/';
  assert.equal(backcountryPmtilesBaseUrl(), 'https://cdn.example.com/tiles');
  assert.equal(backcountryPmtilesUrl('https://cdn.example.com/tiles'), 'https://cdn.example.com/tiles/backcountry.pmtiles');
  assert.equal(
    backcountryCountsUrl('https://cdn.example.com/tiles'),
    'https://cdn.example.com/tiles/backcountry-counts.json',
  );
  assert.equal(backcountryPmtilesEnabled(), true);
});