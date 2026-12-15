import assert from 'node:assert/strict';
import test from 'node:test';
import {
  fishingCountsUrl,
  fishingPmtilesBaseUrl,
  fishingPmtilesEnabled,
  fishingPmtilesUrl,
} from './fishing-tiles-config';

const ENV = process.env;

test('fishing PMTiles config defaults off', () => {
  delete process.env.NEXT_PUBLIC_FISHING_PMTILES_URL;
  delete process.env.NEXT_PUBLIC_FISHING_TILES_BASE_URL;
  assert.equal(fishingPmtilesEnabled(), false);
  assert.equal(fishingPmtilesBaseUrl(), null);
});

test('fishing PMTiles base URL and file paths', () => {
  process.env.NEXT_PUBLIC_FISHING_PMTILES_URL = 'https://cdn.example.com/tiles/';
  assert.equal(fishingPmtilesBaseUrl(), 'https://cdn.example.com/tiles');
  assert.equal(fishingPmtilesUrl('https://cdn.example.com/tiles'), 'https://cdn.example.com/tiles/fishing.pmtiles');
  assert.equal(fishingCountsUrl('https://cdn.example.com/tiles'), 'https://cdn.example.com/tiles/fishing-counts.json');
  assert.equal(fishingPmtilesEnabled(), true);
  process.env.NEXT_PUBLIC_FISHING_PMTILES_URL = ENV.NEXT_PUBLIC_FISHING_PMTILES_URL;
  process.env.NEXT_PUBLIC_FISHING_TILES_BASE_URL = ENV.NEXT_PUBLIC_FISHING_TILES_BASE_URL;
});