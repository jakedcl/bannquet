import assert from 'node:assert/strict';
import test from 'node:test';
import { mountainWeatherPath, placeHref } from './slugs';

test('placeHref uses canonical place id', () => {
  assert.equal(placeHref('mt-marcy'), '/places/mount-marcy');
  assert.equal(placeHref('mount-marcy'), '/places/mount-marcy');
});

test('mountainWeatherPath points at mountains index and place detail', () => {
  assert.equal(mountainWeatherPath('ny'), '/peaks?state=ny');
  assert.equal(mountainWeatherPath('ny', 'adirondack-high-peaks'), '/peaks?state=ny');
  assert.equal(mountainWeatherPath('ny', 'adirondack-high-peaks', 'mount-marcy'), '/places/mount-marcy');
});