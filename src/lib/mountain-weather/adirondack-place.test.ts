import assert from 'node:assert/strict';
import test from 'node:test';
import { placeIsInAdirondacks } from '@/lib/mountain-weather/adirondack-place';

test('placeIsInAdirondacks matches Adirondack browse sections only', () => {
  assert.equal(placeIsInAdirondacks('adirondack-high-peaks'), true);
  assert.equal(placeIsInAdirondacks('northern-adirondacks'), true);
  assert.equal(placeIsInAdirondacks('central-southern-adirondacks'), true);
  assert.equal(placeIsInAdirondacks('catskill-mountains'), false);
  assert.equal(placeIsInAdirondacks('whites'), false);
});