import assert from 'node:assert/strict';
import test from 'node:test';
import { mapSpotHref, spotMapFor } from './map-spot';

test('water things go to the fishing map, land and both to the weather map', () => {
  assert.equal(spotMapFor('Water'), 'fishing');
  assert.equal(spotMapFor('Land'), 'weather');
  assert.equal(spotMapFor('Both'), 'weather');
});

test('a spot link carries lat, lng and zoom', () => {
  assert.equal(mapSpotHref('weather', 44.1123, -73.9234, 13), '/map/weather?lat=44.11230&lng=-73.92340&zoom=13');
  assert.ok(mapSpotHref('fishing', 42, -74)?.startsWith('/map/fishing?'));
});

test('a missing or impossible point gives no link', () => {
  assert.equal(mapSpotHref('weather', null, -73), null);
  assert.equal(mapSpotHref('weather', 95, -73), null);
  assert.equal(mapSpotHref('weather', Number.NaN, -73), null);
});

test('community spots open the community map at the point', () => {
  assert.equal(mapSpotHref('community', 44.1128, -73.9237, 13), '/map/community?lat=44.11280&lng=-73.92370&zoom=13');
});
