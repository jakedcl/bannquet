import assert from 'node:assert/strict';
import test from 'node:test';
import { weatherMapInventory, weatherMapInventoryUnmapped } from '@/lib/maps/objects/weather-map-inventory';

test('weather map inventory lists config layers and registry readers', () => {
  const rows = weatherMapInventory();
  assert.ok(rows.length >= 50);
  assert.ok(rows.some((r) => r.sourceId === 'config-places'));
  assert.ok(rows.some((r) => r.sourceId === 'nws-grid-baseline'));
  assert.ok(rows.some((r) => r.sourceId === 'nws-alerts-active-ne'));
});

test('unmapped inventory rows explain missing geometry', () => {
  const rows = weatherMapInventoryUnmapped();
  assert.ok(rows.every((r) => r.unmappedReason));
  assert.ok(rows.some((r) => r.sourceId === 'nws-ridge-ne-mosaic'));
});