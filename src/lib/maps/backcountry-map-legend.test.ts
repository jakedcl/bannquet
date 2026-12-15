import assert from 'node:assert/strict';
import test from 'node:test';
import {
  BACKCOUNTRY_LEGACY_LEGEND_IDS,
  BACKCOUNTRY_LEGEND_STORAGE_VERSION,
  BACKCOUNTRY_MAP_LEGEND_ID,
  backcountryHubSearchGroupAllowed,
  backcountryLegendEnabledFromCheckedRowIds,
  backcountryMapLegendSwatch,
  buildBackcountryMapLegendRows,
  defaultBackcountryMapLegendRows,
  migrateBackcountryLegendIds,
  resolveBackcountryLegendCheckedIds,
  saveBackcountryLegendCheckedIds,
} from './backcountry-map-legend';
import { defaultBackcountryLegendEnabled } from '@/lib/maps/layers/backcountry-legend-controls';
import { mapLegendStorageKey } from './map-legend';

function memoryStorage(initial: Record<string, string> = {}) {
  const data = new Map(Object.entries(initial));
  return {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => void data.set(key, value),
    removeItem: (key: string) => void data.delete(key),
  };
}

test('backcountryMapLegendSwatch maps line and dot styles', () => {
  const trails = backcountryMapLegendSwatch({
    id: 'trails',
    label: 'Trails',
    color: '#2d5a27',
    variant: 'line',
  });
  assert.equal(trails.kind, 'line');
  if (trails.kind === 'line') assert.equal(trails.dashed, true);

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
  assert.equal(trails.length, 1);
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

test('every old legend row id is covered by a current row, and the two trail rows became one', () => {
  const rows = defaultBackcountryMapLegendRows();
  const rowIds = new Set(rows.map((row) => row.id));
  assert.deepEqual(
    Object.keys(BACKCOUNTRY_LEGACY_LEGEND_IDS).sort(),
    ['at_trail', 'campsite', 'firetower', 'hut', 'parking', 'public_land', 'shelter', 'trail', 'trailhead', 'vista', 'water_source'],
  );
  for (const [oldId, newId] of Object.entries(BACKCOUNTRY_LEGACY_LEGEND_IDS)) {
    assert.ok(rowIds.has(newId), `${oldId} -> ${newId} must be a row`);
  }
  assert.equal(BACKCOUNTRY_LEGACY_LEGEND_IDS.trail, 'trails');
  assert.equal(BACKCOUNTRY_LEGACY_LEGEND_IDS.at_trail, 'trails');
  const legacyTargets = new Set(Object.values(BACKCOUNTRY_LEGACY_LEGEND_IDS));
  for (const id of legacyTargets) assert.ok(rowIds.has(id), `${id} must be a legend row`);
  assert.ok(rowIds.has('park_boundary'));
  assert.ok(rowIds.has('other_member_pins'));
  assert.equal(rows.length, 12);
});

test('migrate keeps current row ids including park boundaries and other member pins', () => {
  assert.deepEqual(
    [...migrateBackcountryLegendIds(['park_boundary', 'other_member_pins', 'shelter'])].sort(),
    ['other_member_pins', 'park_boundary', 'shelter'],
  );
});

test('saved state with either old trail row on turns Trails on; both off leaves it off', () => {
  assert.deepEqual([...migrateBackcountryLegendIds(['trail', 'shelter'])].sort(), ['shelter', 'trails']);
  assert.deepEqual([...migrateBackcountryLegendIds(['at_trail'])], ['trails']);
  assert.deepEqual([...migrateBackcountryLegendIds(['trail', 'at_trail', 'trailhead'])].sort(), ['trailhead', 'trails']);
  assert.deepEqual([...migrateBackcountryLegendIds(['public_land'])], ['public_land']);
  assert.deepEqual([...migrateBackcountryLegendIds(['nonsense'])], []);
});

test('legacy saved legend without park_boundary upgrades it on and rewrites storage', () => {
  const rows = defaultBackcountryMapLegendRows();
  const storage = memoryStorage({
    [mapLegendStorageKey(BACKCOUNTRY_MAP_LEGEND_ID)]: JSON.stringify(['public_land', 'vista']),
  });
  assert.deepEqual(
    [...resolveBackcountryLegendCheckedIds(rows, storage)].sort(),
    ['park_boundary', 'public_land', 'vista'],
  );
  const saved = JSON.parse(storage.getItem(mapLegendStorageKey(BACKCOUNTRY_MAP_LEGEND_ID))!);
  assert.equal(saved.v, BACKCOUNTRY_LEGEND_STORAGE_VERSION);
  assert.deepEqual([...saved.ids].sort(), ['park_boundary', 'public_land', 'vista']);
});

test('versioned legend without park_boundary keeps boundaries off', () => {
  const rows = defaultBackcountryMapLegendRows();
  const storage = memoryStorage({
    [mapLegendStorageKey(BACKCOUNTRY_MAP_LEGEND_ID)]: JSON.stringify({
      v: BACKCOUNTRY_LEGEND_STORAGE_VERSION,
      ids: ['public_land', 'shelter'],
    }),
  });
  assert.deepEqual([...resolveBackcountryLegendCheckedIds(rows, storage)].sort(), ['public_land', 'shelter']);
  const raw = storage.getItem(mapLegendStorageKey(BACKCOUNTRY_MAP_LEGEND_ID));
  assert.deepEqual(JSON.parse(raw!), { v: BACKCOUNTRY_LEGEND_STORAGE_VERSION, ids: ['public_land', 'shelter'] });
});

test('resolveBackcountryLegendCheckedIds migrates old saved state and keeps new state', () => {
  const rows = defaultBackcountryMapLegendRows();
  const old = memoryStorage({
    [mapLegendStorageKey(BACKCOUNTRY_MAP_LEGEND_ID)]: JSON.stringify(['trail', 'public_land', 'vista']),
  });
  assert.deepEqual(
    [...resolveBackcountryLegendCheckedIds(rows, old)].sort(),
    ['park_boundary', 'public_land', 'trails', 'vista'],
  );

  const current = memoryStorage({
    [mapLegendStorageKey(BACKCOUNTRY_MAP_LEGEND_ID)]: JSON.stringify({
      v: BACKCOUNTRY_LEGEND_STORAGE_VERSION,
      ids: ['trails', 'hut', 'park_boundary'],
    }),
  });
  assert.deepEqual([...resolveBackcountryLegendCheckedIds(rows, current)].sort(), ['hut', 'park_boundary', 'trails']);

  const withOtherPins = memoryStorage({
    [mapLegendStorageKey(BACKCOUNTRY_MAP_LEGEND_ID)]: JSON.stringify({
      v: BACKCOUNTRY_LEGEND_STORAGE_VERSION,
      ids: ['other_member_pins', 'public_land'],
    }),
  });
  assert.deepEqual(
    [...resolveBackcountryLegendCheckedIds(rows, withOtherPins)].sort(),
    ['other_member_pins', 'public_land'],
  );

  const empty = memoryStorage({ [mapLegendStorageKey(BACKCOUNTRY_MAP_LEGEND_ID)]: '[]' });
  assert.deepEqual([...resolveBackcountryLegendCheckedIds(rows, empty)], ['park_boundary']);

  const fresh = resolveBackcountryLegendCheckedIds(rows, memoryStorage());
  assert.ok(fresh.has('public_land'));
  assert.ok(fresh.has('park_boundary'));
  assert.ok(!fresh.has('other_member_pins'));
  assert.ok(!fresh.has('trails'));
});

test('saveBackcountryLegendCheckedIds writes the current schema version', () => {
  const storage = memoryStorage();
  assert.equal(saveBackcountryLegendCheckedIds(['shelter', 'park_boundary'], storage), true);
  assert.deepEqual(JSON.parse(storage.getItem(mapLegendStorageKey(BACKCOUNTRY_MAP_LEGEND_ID))!), {
    v: BACKCOUNTRY_LEGEND_STORAGE_VERSION,
    ids: ['shelter', 'park_boundary'],
  });
});
