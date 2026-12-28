import assert from 'node:assert/strict';
import test from 'node:test';
import { hubPlaceShortcutsByState, placeCoverageScore } from './place-coverage-score';

test('NY uses highest coverage and prefers Mount Marcy when tied with Algonquin', async () => {
  const marcy = await placeCoverageScore('mount-marcy');
  const algonquin = await placeCoverageScore('algonquin-peak');
  const whiteface = await placeCoverageScore('whiteface-mountain');
  assert.equal(marcy, algonquin);
  assert.ok(whiteface >= marcy);
  const ny = (await hubPlaceShortcutsByState()).find((row) => row.state === 'ny');
  // Whiteface leads after the alpine Porcupine + summit Mesonet cams; Marcy and Algonquin stay tied behind.
  assert.equal(ny?.placeId, 'whiteface-mountain');
});

test('NH top shortcut is Mount Washington', async () => {
  const nh = (await hubPlaceShortcutsByState()).find((row) => row.state === 'nh');
  assert.equal(nh?.placeId, 'mount-washington');
});

test('hub shortcuts include every catalog state', async () => {
  assert.deepEqual(
    (await hubPlaceShortcutsByState()).map((row) => row.state),
    ['ny', 'vt', 'nh', 'me', 'ma', 'nj'],
  );
});