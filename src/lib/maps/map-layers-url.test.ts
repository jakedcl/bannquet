import assert from 'node:assert/strict';
import test from 'node:test';
import {
  decodeMapLayersParam,
  encodeMapLayersParam,
  MAP_LAYERS_QUERY_PARAM,
  readMapLayersOverride,
  replaceMapLayersInLocation,
} from './map-layers-url';

const VALID = new Set(['trails', 'parking', 'places', 'station:summit']);

test('encode sorts and filters unknown ids', () => {
  assert.equal(encodeMapLayersParam(['parking', 'bogus', 'trails'], VALID), 'parking,trails');
});

test('decode returns null when param absent', () => {
  const params = new URLSearchParams('lat=44.1&lng=-73.9');
  assert.equal(readMapLayersOverride(params, VALID), null);
});

test('decode ignores removed backcountry row ids not in validIds', () => {
  const valid = new Set(['trails', 'parking']);
  assert.deepEqual(decodeMapLayersParam('trails,other_member_pins', valid), new Set(['trails']));
});

test('decode ignores unknown ids', () => {
  assert.deepEqual(
    decodeMapLayersParam('trails,unknown,parking', VALID),
    new Set(['trails', 'parking']),
  );
});

test('empty layers param means all off', () => {
  assert.deepEqual(decodeMapLayersParam('', VALID), new Set());
});

test('url layers override wins over saved state when read first', () => {
  const saved = new Set(['places', 'trails']);
  const params = new URLSearchParams(`${MAP_LAYERS_QUERY_PARAM}=parking`);
  const fromUrl = readMapLayersOverride(params, VALID);
  assert.ok(fromUrl);
  assert.deepEqual(fromUrl, new Set(['parking']));
  assert.ok(!fromUrl.has('places'));
  assert.notDeepEqual(fromUrl, saved);
});

test('replaceMapLayersInLocation updates layers query only', () => {
  const calls: string[] = [];
  const prevWindow = globalThis.window;
  const prevHistory = globalThis.history;
  Object.defineProperty(globalThis, 'window', {
    configurable: true,
    value: {
      location: new URL('https://example.test/map/fishing?lat=44&lng=-73&zoom=10'),
      history: {
        state: {},
        replaceState(_state: unknown, _title: string, path: string) {
          calls.push(path);
        },
      },
    },
  });
  Object.defineProperty(globalThis, 'history', {
    configurable: true,
    value: (globalThis as { window: { history: History } }).window.history,
  });

  try {
    replaceMapLayersInLocation(['parking', 'trails'], VALID);
    assert.equal(calls.length, 1);
    assert.match(calls[0]!, /layers=parking%2Ctrails/);
    assert.match(calls[0]!, /lat=44/);
  } finally {
    Object.defineProperty(globalThis, 'window', { configurable: true, value: prevWindow });
    Object.defineProperty(globalThis, 'history', { configurable: true, value: prevHistory });
  }
});