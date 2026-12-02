import assert from 'node:assert/strict';
import test from 'node:test';
import { MAP_MENU_LINKS, MAP_TYPES, mapTypeForPath, WEATHER_INTERACTIVE_MAP_HREF } from './map-types';

test('MAP_TYPES lists four map kinds with stable hrefs', () => {
  assert.equal(MAP_TYPES.length, 4);
  assert.deepEqual(
    MAP_TYPES.map((t) => t.href),
    ['/map/community', '/map/weather', '/map/fishing', '/map/backcountry'],
  );
});

test('menu links include the hub and every map type', () => {
  assert.ok(MAP_MENU_LINKS.some((l) => l.href === '/map'));
  for (const type of MAP_TYPES) {
    assert.ok(MAP_MENU_LINKS.some((l) => l.href === type.href));
  }
});

test('mapTypeForPath resolves child routes', () => {
  assert.equal(mapTypeForPath('/map/fishing')?.id, 'fishing');
  assert.equal(mapTypeForPath('/map'), null);
});

test('WEATHER_INTERACTIVE_MAP_HREF matches the weather map type', () => {
  assert.equal(WEATHER_INTERACTIVE_MAP_HREF, '/map/weather');
  assert.equal(mapTypeForPath(WEATHER_INTERACTIVE_MAP_HREF)?.id, 'weather');
});