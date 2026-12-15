import assert from 'node:assert/strict';
import test from 'node:test';
import { splitLegendRowsByMore, mapLegendMoreOpenKey } from '@/lib/maps/map-legend-more';

test('splitLegendRowsByMore partitions rows', () => {
  const rows = [
    { id: 'a', label: 'A', swatch: { kind: 'dot' as const, color: '#000' }, checked: true },
    { id: 'b', label: 'B', swatch: { kind: 'dot' as const, color: '#000' }, checked: false, more: true },
  ];
  const split = splitLegendRowsByMore(rows);
  assert.deepEqual(split.main.map((row) => row.id), ['a']);
  assert.deepEqual(split.more.map((row) => row.id), ['b']);
});

test('mapLegendMoreOpenKey is namespaced per map', () => {
  assert.equal(mapLegendMoreOpenKey('fishing'), 'bannquet:map-legend-more-open:fishing');
});