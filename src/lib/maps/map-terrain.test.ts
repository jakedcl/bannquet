import assert from 'node:assert/strict';
import test from 'node:test';
import type { Map as MlMap } from 'maplibre-gl';
import { applyMapTerrain } from '@/lib/maps/map-terrain';

function fakeMap() {
  const calls: string[] = [];
  const sources = new Set<string>();
  const map = {
    isStyleLoaded: () => true,
    getSource: (id: string) => (sources.has(id) ? {} : undefined),
    addSource: (id: string) => { sources.add(id); calls.push(`addSource:${id}`); },
    setTerrain: (value: unknown) => calls.push(`setTerrain:${value ? 'on' : 'off'}`),
    setSky: () => calls.push('setSky'),
    easeTo: (o: { pitch: number }) => calls.push(`easeTo:${o.pitch}`),
    once: (_e: string, fn: () => void) => { calls.push('once'); fn(); },
  };
  return { map: map as unknown as MlMap, calls };
}

test('turning 3D on adds the source once, sets terrain and sky, and tilts', () => {
  (globalThis as { window?: unknown }).window = { location: { origin: 'https://example.test' } };
  const { map, calls } = fakeMap();
  applyMapTerrain(map, true, true, { sourceId: 'a-dem', tiltPitch: 60 });
  applyMapTerrain(map, true, true, { sourceId: 'a-dem', tiltPitch: 60 });
  assert.equal(calls.filter((c) => c === 'addSource:a-dem').length, 1);
  assert.ok(calls.includes('setTerrain:on') && calls.includes('setSky') && calls.includes('easeTo:60'));
});

test('turning 3D off without ease clears terrain at once; with ease it levels first', () => {
  const instant = fakeMap();
  applyMapTerrain(instant.map, false, false, { sourceId: 'a-dem', tiltPitch: 60 });
  assert.deepEqual(instant.calls, ['setTerrain:off']);
  const eased = fakeMap();
  applyMapTerrain(eased.map, false, true, { sourceId: 'a-dem', tiltPitch: 60 });
  assert.deepEqual(eased.calls, ['easeTo:0', 'once', 'setTerrain:off']);
});
