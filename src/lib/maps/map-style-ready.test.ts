import assert from 'node:assert/strict';
import test from 'node:test';
import type { Map as MlMap } from 'maplibre-gl';
import { whenMapStyleReady } from '@/lib/maps/map-style-ready';

test('whenMapStyleReady runs immediately when the style is already loaded', () => {
  let ran = false;
  const map = {
    isStyleLoaded: () => true,
    once: () => {
      throw new Error('should not wait');
    },
  } as unknown as MlMap;
  whenMapStyleReady(map, () => {
    ran = true;
  });
  assert.equal(ran, true);
});

test('whenMapStyleReady waits for style.load when needed', () => {
  let loaded = false;
  let ran = false;
  const map = {
    isStyleLoaded: () => loaded,
    once: (_event: string, fn: () => void) => {
      loaded = true;
      fn();
    },
  } as unknown as MlMap;
  whenMapStyleReady(map, () => {
    ran = true;
  });
  assert.equal(ran, true);
});