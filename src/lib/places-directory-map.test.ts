import test from 'node:test';
import assert from 'node:assert/strict';
import { buildUnifiedPlaceDirectory } from '@/lib/places-directory';
import { placeDirectoryMapPins } from '@/lib/places-directory-map';

test('curated places directory has 153 rows across three kinds', () => {
  const rows = buildUnifiedPlaceDirectory();
  assert.equal(rows.length, 153);
  const kinds = new Set(rows.map((r) => r.kind));
  assert.deepEqual([...kinds].sort(), ['freshwater', 'mountain', 'saltwater']);
  const mountains = placeDirectoryMapPins(rows.filter((r) => r.kind === 'mountain'));
  assert.equal(mountains.length, 89);
});

test('placeDirectoryMapPins drops unset coordinates', () => {
  const rows = buildUnifiedPlaceDirectory();
  const withoutGauges = rows.filter((r) => r.kind !== 'freshwater' || (r.lat !== 0 && r.lng !== 0));
  assert.ok(placeDirectoryMapPins(withoutGauges).length < rows.length);
});