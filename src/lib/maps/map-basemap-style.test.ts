import assert from 'node:assert/strict';
import test from 'node:test';
import { loadBasemapStyle, rasterFallbackStyle } from '@/lib/maps/map-basemap-style';

type Looks = { sources: Record<string, unknown>; layers: { id: string }[] };

test('each base mode has its own raster fallback', () => {
  const topo = rasterFallbackStyle('topo') as unknown as Looks;
  const sat = rasterFallbackStyle('satellite') as unknown as Looks;
  const hybrid = rasterFallbackStyle('hybrid') as unknown as Looks;
  assert.ok(topo.layers.length > 0 && sat.layers.length > 0 && hybrid.layers.length > 0);
  assert.notDeepEqual(Object.keys(topo.sources), Object.keys(sat.sources));
  assert.ok(hybrid.layers.some((layer) => layer.id.includes('hybrid')));
});

test('fishing and backcountry use the topo look', () => {
  assert.deepEqual(rasterFallbackStyle('fishing'), rasterFallbackStyle('topo'));
  assert.deepEqual(rasterFallbackStyle('backcountry'), rasterFallbackStyle('topo'));
});

test('when OpenFreeMap fails the loader returns the raster fallback and no vector style', async () => {
  const failing = (async () => ({ ok: false, status: 503 })) as unknown as typeof fetch;
  const loaded = await loadBasemapStyle('topo', 'https://example.test/terrain/{z}/{x}/{y}', failing);
  assert.equal(loaded.openFreeMap, null);
  assert.deepEqual(loaded.style, rasterFallbackStyle('topo'));
});

test('when OpenFreeMap loads the loader composes the look on it', async () => {
  const raw = { version: 8, sources: {}, layers: [{ id: 'land', type: 'background' }] };
  const ok = (async () => ({ ok: true, json: async () => raw })) as unknown as typeof fetch;
  const loaded = await loadBasemapStyle('satellite', 'https://example.test/terrain/{z}/{x}/{y}', ok);
  assert.deepEqual(loaded.openFreeMap, raw);
  assert.notDeepEqual(loaded.style, rasterFallbackStyle('satellite'));
});
