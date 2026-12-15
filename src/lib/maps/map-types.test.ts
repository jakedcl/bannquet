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

test('menu links include the hub and every map preset', () => {
  assert.ok(MAP_MENU_LINKS.some((l) => l.href === '/map'));
  assert.ok(MAP_MENU_LINKS.some((l) => l.href === '/map?preset=hike'));
  assert.ok(MAP_MENU_LINKS.some((l) => l.href === '/map?preset=fish'));
  assert.ok(MAP_MENU_LINKS.some((l) => l.href === '/map?preset=weather'));
  assert.ok(MAP_MENU_LINKS.some((l) => l.href === '/map?preset=community'));
});

test('mapTypeForPath resolves legacy child routes', () => {
  assert.equal(mapTypeForPath('/map/fishing')?.id, 'fishing');
  assert.equal(mapTypeForPath('/map'), null);
});

test('WEATHER_INTERACTIVE_MAP_HREF opens the weather preset on the unified map', () => {
  assert.equal(WEATHER_INTERACTIVE_MAP_HREF, '/map?preset=weather');
});