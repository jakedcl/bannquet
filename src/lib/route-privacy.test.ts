import assert from 'node:assert/strict';
import test from 'node:test';
import { seesWholeRoute } from './route-privacy';

test('only the owner sees the hidden ends', () => {
  const route = { hideEnds: true, ownerId: 'u1' };
  assert.equal(seesWholeRoute(route, 'u1'), true);
  assert.equal(seesWholeRoute(route, 'u2'), false);
  assert.equal(seesWholeRoute(route, null), false);
  assert.equal(seesWholeRoute({ hideEnds: true, ownerId: null }, null), false);
  assert.equal(seesWholeRoute({ hideEnds: false, ownerId: 'u1' }, null), true);
});
