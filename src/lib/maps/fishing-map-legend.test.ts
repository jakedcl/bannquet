import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildFishingMapLegendRows,
  defaultFishingMapLegendRows,
  fishingHubSearchGroupAllowed,
  fishingMapLegendSwatch,
  fishingLegendEnabledFromCheckedRowIds,
} from './fishing-map-legend';
import { defaultFishingLegendEnabled } from '@/lib/maps/layers/fishing-legend-controls';

test('fishingMapLegendSwatch maps variants', () => {
  const depth = fishingMapLegendSwatch({
    id: 'depth',
    label: 'Depth',
    color: '#1a6b8a',
    group: 'conditions',
    variant: 'depth',
  });
  assert.equal(depth.kind, 'gradient');

  const line = fishingMapLegendSwatch({
    id: 'trout_stream',
    label: 'Trout stream',
    color: '#2d6a4f',
    group: 'trout',
    variant: 'line',
  });
  assert.equal(line.kind, 'line');
  if (line.kind === 'line') assert.equal(line.dashed, true);
});

test('defaultFishingMapLegendRows uses default enabled groups', () => {
  const rows = defaultFishingMapLegendRows();
  assert.ok(rows.length > 0);
  const conditions = rows.filter((row) => row.group === 'conditions');
  assert.ok(conditions.length > 0);
  assert.ok(conditions.every((row) => row.checked));
  const salt = rows.filter((row) => row.group === 'saltwater');
  assert.ok(salt.length > 0);
  assert.ok(salt.every((row) => !row.checked));
});

test('fishingLegendEnabledFromCheckedRowIds restores group toggles', () => {
  const rows = defaultFishingMapLegendRows();
  const checked = new Set(rows.filter((row) => row.group === 'access').map((row) => row.id));
  const enabled = fishingLegendEnabledFromCheckedRowIds(rows, checked);
  assert.ok(enabled.has('group:access'));
  assert.ok(enabled.has('parking'));
});

test('fishingHubSearchGroupAllowed respects legend groups', () => {
  const enabled = defaultFishingLegendEnabled();
  assert.ok(fishingHubSearchGroupAllowed(enabled, 'freshwater'));
  assert.equal(fishingHubSearchGroupAllowed(enabled, 'saltwater'), false);

  const withSalt = new Set(enabled);
  withSalt.add('group:saltwater');
  assert.ok(fishingHubSearchGroupAllowed(withSalt, 'saltwater'));
});

test('buildFishingMapLegendRows mirrors enabled state', () => {
  const enabled = defaultFishingLegendEnabled();
  enabled.delete('river');
  const rows = buildFishingMapLegendRows({ river: 3 }, enabled);
  const river = rows.find((row) => row.id === 'river');
  assert.equal(river?.count, 3);
  assert.equal(river?.checked, false);
});