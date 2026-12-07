import assert from 'node:assert/strict';
import test from 'node:test';
import {
  backcountryHubSearchGroupAllowed,
  backcountryLegendEnabledFromCheckedRowIds,
  backcountryMapLegendSwatch,
  buildBackcountryMapLegendRows,
  defaultBackcountryMapLegendRows,
} from './backcountry-map-legend';
import { defaultBackcountryLegendEnabled } from '@/lib/maps/layers/backcountry-legend-controls';

test('backcountryMapLegendSwatch maps line and dot styles', () => {
  const trail = backcountryMapLegendSwatch({
    id: 'trail',
    label: 'Hiking trail',
    color: '#2d5a27',
    variant: 'line',
  });
  assert.equal(trail.kind, 'line');
  if (trail.kind === 'line') assert.equal(trail.dashed, true);

  const shelter = backcountryMapLegendSwatch({
    id: 'shelter',
    label: 'Shelter',
    color: '#6b4a2e',
    variant: 'dot',
  });
  assert.equal(shelter.kind, 'dot');
});

test('defaultBackcountryMapLegendRows honors default groups', () => {
  const rows = defaultBackcountryMapLegendRows();
  const trails = rows.filter((row) => row.group === 'trails');
  assert.ok(trails.every((row) => !row.checked));
  const land = rows.find((row) => row.id === 'public_land');
  assert.ok(land?.checked);
});

test('backcountryHubSearchGroupAllowed mirrors legend groups', () => {
  const enabled = defaultBackcountryLegendEnabled();
  assert.ok(backcountryHubSearchGroupAllowed(enabled, 'backcountry_land'));
  assert.ok(backcountryHubSearchGroupAllowed(enabled, 'backcountry_sites'));
  assert.equal(backcountryHubSearchGroupAllowed(enabled, 'backcountry_trails'), false);
});

test('backcountryLegendEnabledFromCheckedRowIds restores groups', () => {
  const rows = defaultBackcountryMapLegendRows();
  const checked = new Set(['shelter', 'hut']);
  const enabled = backcountryLegendEnabledFromCheckedRowIds(rows, checked);
  assert.ok(enabled.has('group:sites'));
  assert.ok(enabled.has('shelter'));
});

test('buildBackcountryMapLegendRows reflects enabled set', () => {
  const enabled = defaultBackcountryLegendEnabled();
  enabled.delete('public_land');
  const rows = buildBackcountryMapLegendRows({ public_land: 4 }, enabled);
  const land = rows.find((row) => row.id === 'public_land');
  assert.equal(land?.checked, false);
});