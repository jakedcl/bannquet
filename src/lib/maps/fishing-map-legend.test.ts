import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildFishingMapLegendRows,
  defaultFishingMapLegendRows,
  FISHING_MAP_LEGEND_ID,
  fishingHubSearchGroupAllowed,
  fishingLegendEnabledFromCheckedRowIds,
  fishingLegendRowIdsFromSavedIds,
  fishingMapLegendSwatch,
  migrateFishingLegendStorage,
} from './fishing-map-legend';
import { defaultFishingLegendEnabled } from '@/lib/maps/layers/fishing-legend-controls';
import { FISHING_LEGEND_ENTRIES } from '@/lib/maps/layers/fishing-meta';
import { loadMapLegendCheckedIds, mapLegendStorageKey, type StorageLike } from '@/lib/maps/map-legend';

function memoryStorage(initial: Record<string, string> = {}): StorageLike & { data: Record<string, string> } {
  const data = { ...initial };
  return {
    data,
    getItem: (key) => data[key] ?? null,
    setItem: (key, value) => {
      data[key] = value;
    },
    removeItem: (key) => {
      delete data[key];
    },
  };
}

test('fishingMapLegendSwatch maps variants', () => {
  const depth = fishingMapLegendSwatch({
    id: 'depth',
    label: 'Depth',
    color: '#1a6b8a',
    row: 'conditions',
    variant: 'depth',
  });
  assert.equal(depth.kind, 'gradient');

  const line = fishingMapLegendSwatch({
    id: 'trout_stream',
    label: 'Trout stream',
    color: '#2d6a4f',
    row: 'trout',
    variant: 'line',
  });
  assert.equal(line.kind, 'line');
  if (line.kind === 'line') assert.equal(line.dashed, true);
});

test('the legend is nine plain rows with a swatch and no group headings', () => {
  const rows = defaultFishingMapLegendRows();
  assert.deepEqual(
    rows.map((row) => row.label),
    ['Conditions now', 'Water access', 'Parking', 'Trout water', 'Stocked', 'Rules', 'Lakes', 'Ocean', 'State picks'],
  );
  assert.ok(rows.every((row) => row.group === undefined && row.swatch));
});

test('defaultFishingMapLegendRows keeps conditions, access and lakes on and the rest off', () => {
  const rows = defaultFishingMapLegendRows();
  assert.deepEqual(rows.filter((row) => row.checked).map((row) => row.id), ['conditions', 'access', 'lakes']);
});

test('fishingLegendEnabledFromCheckedRowIds restores the checked rows', () => {
  const rows = defaultFishingMapLegendRows();
  const enabled = fishingLegendEnabledFromCheckedRowIds(rows, new Set(['trout', 'ocean', 'nonsense']));
  assert.deepEqual([...enabled].sort(), ['ocean', 'trout']);
});

test('fishingHubSearchGroupAllowed follows the rows: saltwater search needs Ocean', () => {
  const enabled = defaultFishingLegendEnabled();
  assert.ok(fishingHubSearchGroupAllowed(enabled, 'freshwater'));
  assert.equal(fishingHubSearchGroupAllowed(enabled, 'saltwater'), false);

  const withOcean = new Set(enabled);
  withOcean.add('ocean');
  assert.ok(fishingHubSearchGroupAllowed(withOcean, 'saltwater'));
  assert.equal(fishingHubSearchGroupAllowed(new Set(['ocean']), 'freshwater'), false);
});

test('buildFishingMapLegendRows mirrors enabled state and counts', () => {
  const enabled = defaultFishingLegendEnabled();
  enabled.delete('conditions');
  const rows = buildFishingMapLegendRows({ conditions: 3 }, enabled);
  const conditions = rows.find((row) => row.id === 'conditions');
  assert.equal(conditions?.count, 3);
  assert.equal(conditions?.checked, false);
});

test('every old legend id migrates to a row, so no saved choice is dropped', () => {
  for (const entry of FISHING_LEGEND_ENTRIES) {
    if (!entry.row) continue;
    assert.deepEqual(fishingLegendRowIdsFromSavedIds([entry.id]), [entry.row], entry.id);
  }
});

test('the old default list migrates to the new defaults', () => {
  const oldDefaults = [
    'river', 'lake', 'depth', 'usgs_flow', 'harbor_met', 'harbor_water_level',
    'fishing_access', 'fishing_pier', 'fishing_parking', 'family_fishing', 'fishing_facility',
    'lake_cold', 'lake_warm', 'lake_mixed',
  ];
  assert.deepEqual(fishingLegendRowIdsFromSavedIds(oldDefaults), ['conditions', 'access', 'angler_parking', 'lakes']);
});

test('a row is on when any of its old entries was on', () => {
  assert.deepEqual(fishingLegendRowIdsFromSavedIds(['wild_trout', 'tide_station', 'unknown_id']), ['trout', 'ocean']);
  assert.deepEqual(fishingLegendRowIdsFromSavedIds(['unknown_id']), []);
  assert.deepEqual(fishingLegendRowIdsFromSavedIds([]), []);
});

test('a list that already holds row ids is kept as it is', () => {
  assert.deepEqual(fishingLegendRowIdsFromSavedIds(['trout', 'river']), ['trout']);
});

test('migrateFishingLegendStorage rewrites old ids once and leaves new or empty lists alone', () => {
  const key = mapLegendStorageKey(FISHING_MAP_LEGEND_ID);
  const old = memoryStorage({ [key]: JSON.stringify(['river', 'trout_stream', 'tide_station']) });
  assert.equal(migrateFishingLegendStorage(old), true);
  assert.deepEqual(JSON.parse(old.data[key]), ['conditions', 'trout', 'ocean']);
  assert.equal(migrateFishingLegendStorage(old), false);

  const empty = memoryStorage({ [key]: '[]' });
  assert.equal(migrateFishingLegendStorage(empty), false);
  assert.equal(empty.data[key], '[]');

  assert.equal(migrateFishingLegendStorage(memoryStorage()), false);
  assert.equal(migrateFishingLegendStorage(memoryStorage({ [key]: 'not json' })), false);
});

test('a migrated list is what the screen reads back for the new rows', () => {
  const key = mapLegendStorageKey(FISHING_MAP_LEGEND_ID);
  const store = memoryStorage({ [key]: JSON.stringify(['kids_pond', 'special_regulation']) });
  migrateFishingLegendStorage(store);
  const valid = new Set(defaultFishingMapLegendRows().map((row) => row.id));
  const checked = loadMapLegendCheckedIds(FISHING_MAP_LEGEND_ID, [], valid, store);
  assert.deepEqual([...checked].sort(), ['rules', 'stocked']);
});
