import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { FISHING_GIS_KINDS } from '@/lib/fishing/fishing-gis-types';
import {
  applyFishingLegendVisibility,
  defaultFishingLegendEnabled,
  fishingLegendCountsFromGis,
  fishingLegendLayerIds,
  fishingLegendRowForGisKind,
  fishingLegendRowLayerIds,
  fishingLegendToggles,
  fishingVisiblePointKinds,
  toggleFishingLegend,
} from './fishing-legend-controls';
import {
  FISHING_LEGEND_ENTRIES,
  FISHING_LEGEND_ROWS,
  type FishingLegendRowId,
  gisLayerId,
  layerId,
  FISHING_PARKING_LAYER,
} from './fishing-meta';

/**
 * Every legend entry of the old 33-row legend (plus the unlisted "stocking") and the row that controls it now.
 * A new entry has to be added here on purpose, and nothing may be removed from it.
 */
const OLD_ENTRY_ROWS: Record<string, FishingLegendRowId | null> = {
  river: 'conditions',
  lake: 'lakes',
  depth: 'conditions',
  fishing_access: 'access',
  fishing_pier: 'access',
  parking: 'access',
  family_fishing: 'access',
  fishing_facility: 'access',
  lake_cold: 'lakes',
  lake_warm: 'lakes',
  lake_mixed: 'lakes',
  trout_stream: 'trout',
  wild_trout_stream: 'trout',
  trout_reproduction: 'trout',
  best_fishing: 'picks',
  wild_trout: 'trout',
  special_regulation: 'rules',
  restricted_stream: 'rules',
  pfr_access: 'rules',
  streambank_fishing: 'rules',
  stocked_water: 'stocked',
  stocking_planned: 'stocked',
  stocked_stream: 'stocked',
  stocked_lake: 'stocked',
  kids_pond: 'stocked',
  stocking: 'stocked',
  usgs_flow: 'conditions',
  harbor_met: 'conditions',
  harbor_water_level: 'conditions',
  coastal_access: 'access',
  fish_consumption_advisory: 'rules',
  ocean_fishing_area: 'ocean',
  artificial_reef: 'ocean',
  tide_station: 'ocean',
};

/** Every GIS kind the fishing loaders produce and the row whose switch shows it. */
const GIS_KIND_ROWS: Record<string, FishingLegendRowId> = {
  trout_stream: 'trout',
  special_regulation: 'rules',
  special_regulation_lake: 'rules',
  restricted_stream: 'rules',
  restricted_lake: 'rules',
  pfr_access: 'rules',
  streambank_fishing: 'rules',
  wild_trout: 'trout',
  boat_launch: 'access',
  fishing_pier: 'access',
  fishing_access: 'access',
  dec_parking: 'access',
  stocked_stream: 'stocked',
  stocked_lake: 'stocked',
  kids_pond: 'stocked',
  family_fishing: 'access',
  fishing_facility: 'access',
  lake_guide: 'lakes',
  stocked_water: 'stocked',
  stocking_planned: 'stocked',
  wild_trout_stream: 'trout',
  trout_reproduction: 'trout',
  best_fishing_stream: 'picks',
  best_fishing_lake: 'picks',
  coastal_access: 'access',
  fish_consumption_advisory: 'rules',
  ocean_fishing_area: 'ocean',
  artificial_reef: 'ocean',
  tide_station: 'ocean',
  harbor_met: 'conditions',
  harbor_water_level: 'conditions',
  usgs_flow: 'conditions',
};

describe('fishing legend rows', () => {
  test('there are eight rows and every old legend id is controlled by the row named here', () => {
    assert.equal(FISHING_LEGEND_ROWS.length, 8);
    for (const [id, row] of Object.entries(OLD_ENTRY_ROWS)) {
      const entry = FISHING_LEGEND_ENTRIES.find((candidate) => candidate.id === id);
      assert.ok(entry, `old legend id "${id}" is still in the catalog`);
      assert.equal(entry.row, row, `old legend id "${id}"`);
    }
    // The catalog may only grow by ids this table knows about, apart from the boat launch it gained.
    const extra = FISHING_LEGEND_ENTRIES.map((entry) => entry.id).filter((id) => !(id in OLD_ENTRY_ROWS));
    assert.deepEqual(extra.sort(), ['boat_launch', 'community_put_in'].sort());
    assert.equal(FISHING_LEGEND_ENTRIES.find((entry) => entry.id === 'boat_launch')?.row, 'access');
  });

  test('every old entry keeps its layers, now switched by its row', () => {
    for (const entry of FISHING_LEGEND_ENTRIES) {
      const entryLayers = fishingLegendLayerIds(entry.id);
      if (!entry.row) {
        // Stocking flow pins have no switch and are always drawn, as before.
        assert.deepEqual(entryLayers, [], entry.id);
        continue;
      }
      const rowLayers = fishingLegendRowLayerIds(entry.row);
      for (const lid of entryLayers) assert.ok(rowLayers.includes(lid), `${entry.id}: ${lid} is in ${entry.row}`);
    }
    // Entries drawn from the place and basemap sources have layers of their own.
    assert.deepEqual(fishingLegendLayerIds('river'), [layerId('River')]);
    assert.deepEqual(fishingLegendLayerIds('lake'), [layerId('Lake')]);
    assert.deepEqual(fishingLegendLayerIds('parking'), [FISHING_PARKING_LAYER]);
    assert.ok(fishingLegendLayerIds('depth').length >= 3);
    assert.ok(fishingLegendRowLayerIds('conditions').includes(layerId('River')));
    assert.ok(fishingLegendRowLayerIds('lakes').includes(layerId('Lake')));
    assert.ok(fishingLegendRowLayerIds('access').includes(FISHING_PARKING_LAYER));
    assert.ok(fishingLegendRowLayerIds('rules').includes(`${gisLayerId('fish_consumption_advisory')}-fill`));
  });

  test('every GIS kind the loaders produce is switched by exactly the row named here', () => {
    assert.deepEqual([...FISHING_GIS_KINDS].sort(), Object.keys(GIS_KIND_ROWS).sort());
    for (const kind of FISHING_GIS_KINDS) {
      assert.equal(fishingLegendRowForGisKind(kind), GIS_KIND_ROWS[kind], kind);
    }
  });

  test('no layer is switched by two rows', () => {
    const owner = new Map<string, string>();
    for (const row of FISHING_LEGEND_ROWS) {
      for (const lid of fishingLegendRowLayerIds(row.id)) {
        assert.equal(owner.get(lid), undefined, `${lid} is in ${owner.get(lid)} and ${row.id}`);
        owner.set(lid, row.id);
      }
    }
  });

  test('defaults: conditions, access and lakes start on, as those groups did', () => {
    const enabled = defaultFishingLegendEnabled();
    assert.deepEqual([...enabled].sort(), ['access', 'conditions', 'lakes']);
    assert.ok(!enabled.has('stocked'));
    assert.ok(!enabled.has('ocean'));
  });

  test('toggling a row switches it and ignores ids that are not rows', () => {
    const on = toggleFishingLegend(defaultFishingLegendEnabled(), 'trout');
    assert.ok(on.has('trout'));
    assert.ok(!toggleFishingLegend(on, 'trout').has('trout'));
    assert.deepEqual([...toggleFishingLegend(on, 'trout_stream')].sort(), [...on].sort());
    const toggles = fishingLegendToggles({ trout: 4 }, on)[0].toggles;
    assert.equal(toggles.length, 8);
    assert.deepEqual(toggles.find((row) => row.id === 'trout'), { id: 'trout', label: 'Trout water', count: 4, enabled: true });
  });

  test('point kinds drawn follow the rows that are on', () => {
    const enabled = defaultFishingLegendEnabled();
    const kinds = fishingVisiblePointKinds(enabled);
    assert.ok(kinds.includes('fishing_access') && kinds.includes('usgs_flow') && kinds.includes('boat_launch'));
    assert.ok(!kinds.includes('stocked_water') && !kinds.includes('tide_station'));
    assert.deepEqual(fishingVisiblePointKinds(new Set()), []);
  });

  test('the stocking-report pins are switched by the Stocked row', () => {
    assert.deepEqual(fishingLegendRowLayerIds('stocked').includes('bannquet-fishing-stocking'), true);
  });

  test('row counts add up the kinds each row draws and the place pins', () => {
    const counts = fishingLegendCountsFromGis(
      { fishing_access: 3, boat_launch: 2, usgs_flow: 5, lake_guide: 7, special_regulation: 1, special_regulation_lake: 2 },
      { river: 10, lake: 4, stocking: 99, parking: 6, putIns: 0 },
    );
    assert.equal(counts.access, 3 + 2 + 6);
    assert.equal(counts.conditions, 5 + 10);
    assert.equal(counts.lakes, 7 + 4);
    assert.equal(counts.rules, 3);
    assert.equal(counts.stocked, 99);
  });
});

type FakeLayer = { visibility: string | undefined };

function fakeMap(layerIds: string[]) {
  const layers = new Map<string, FakeLayer>(layerIds.map((id) => [id, { visibility: undefined }]));
  return {
    layers,
    getLayer: (id: string) => (layers.has(id) ? {} : undefined),
    setLayoutProperty: (id: string, prop: string, value: string) => {
      if (prop === 'visibility') layers.get(id)!.visibility = value;
    },
  };
}

describe('applyFishingLegendVisibility', () => {
  test('a row switches every layer it carries and the shared point layers follow the point kinds', () => {
    const points = ['bannquet-fishing-gis-points', 'bannquet-fishing-gis-points-hit'];
    const all = [...new Set(FISHING_LEGEND_ROWS.flatMap((row) => fishingLegendRowLayerIds(row.id))), ...points];
    const map = fakeMap(all);
    applyFishingLegendVisibility(map as never, new Set(['trout']));
    for (const lid of fishingLegendRowLayerIds('trout')) assert.equal(map.layers.get(lid)?.visibility, 'visible', lid);
    for (const lid of fishingLegendRowLayerIds('rules')) assert.equal(map.layers.get(lid)?.visibility, 'none', lid);
    // Trout draws no point kinds, so the clustered point layers hide.
    for (const lid of points) assert.equal(map.layers.get(lid)?.visibility, 'none', lid);
    applyFishingLegendVisibility(map as never, new Set(['trout', 'access']));
    for (const lid of points) assert.equal(map.layers.get(lid)?.visibility, 'visible', lid);
  });
});
