import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import {
  buildBackcountryMapLegendRows,
  defaultBackcountryMapLegendRows,
} from '@/lib/maps/backcountry-map-legend';
import { defaultBackcountryLegendEnabled } from '@/lib/maps/layers/backcountry-legend-controls';
import { BACKCOUNTRY_LEGEND_ENTRIES } from '@/lib/maps/layers/backcountry-meta';
import {
  buildFishingMapLegendRows,
  defaultFishingMapLegendRows,
} from '@/lib/maps/fishing-map-legend';
import { defaultFishingLegendEnabled } from '@/lib/maps/layers/fishing-legend-controls';
import { FISHING_LEGEND_ROWS } from '@/lib/maps/layers/fishing-meta';
import { buildWeatherLegendSections } from '@/lib/maps/weather-map-legend';
import { defaultWeatherControls } from '@/lib/maps/objects/weather-controls';
import { weatherMapObjectsFromConfig } from '@/lib/maps/objects/weather-map-catalog.server';
import { buildCommunityMapLegendRows } from '@/lib/maps/community-map-legend';
import { emptyFilters } from '@/lib/maps/map-explore';
import { mapLayerRegistryLegendRowIds } from '@/lib/maps/registry/index';

const SNAP_DIR = path.join(import.meta.dirname, 'snapshots');

const FIXED_BC_COUNTS = Object.fromEntries(BACKCOUNTRY_LEGEND_ENTRIES.map((e) => [e.id, 1000]));
const FIXED_FISH_COUNTS = Object.fromEntries(FISHING_LEGEND_ROWS.map((r) => [r.id, 500]));

type LegendSnapRow = {
  id: string;
  label: string;
  checked: boolean;
  more?: boolean;
  group?: string;
  count?: number | string;
};

function snapBackcountry(): LegendSnapRow[] {
  return buildBackcountryMapLegendRows(FIXED_BC_COUNTS, defaultBackcountryLegendEnabled()).map((row) => {
    const out: LegendSnapRow = {
      id: row.id,
      label: row.label,
      checked: row.checked,
      more: row.more,
      count: row.count,
    };
    if (row.group) out.group = row.group;
    return out;
  });
}

function snapFishing(): LegendSnapRow[] {
  return buildFishingMapLegendRows(FIXED_FISH_COUNTS, defaultFishingLegendEnabled()).map((row) => ({
    id: row.id,
    label: row.label,
    checked: row.checked,
    more: row.more,
    count: row.count,
  }));
}

async function snapWeather(): Promise<LegendSnapRow[]> {
  const objects = await weatherMapObjectsFromConfig();
  const sections = buildWeatherLegendSections(objects, defaultWeatherControls(), new Set());
  const flat = [
    ...sections.points,
    ...sections.stations,
    ...sections.stationTypes,
    ...sections.areas,
    ...sections.backgrounds,
  ];
  return flat.map((row) => ({
    id: row.id,
    label: row.label,
    checked: row.checked,
    more: row.more,
    count: row.count ?? 'none',
  }));
}

function snapCommunityEmpty(): LegendSnapRow[] {
  return buildCommunityMapLegendRows([], emptyFilters).map((row) => ({
    id: row.id,
    label: row.label,
    checked: row.checked,
    count: row.count,
    more: row.more,
    group: row.group,
  }));
}

function readSnap(name: string): unknown {
  return JSON.parse(readFileSync(path.join(SNAP_DIR, `${name}.json`), 'utf8'));
}

test('backcountry legend snapshot (order, labels, defaults, More)', () => {
  assert.deepEqual(snapBackcountry(), readSnap('backcountry-legend'));
  assert.deepEqual(
    defaultBackcountryMapLegendRows(FIXED_BC_COUNTS).map((r) => r.id),
    readSnap('backcountry-legend-ids'),
  );
});

test('fishing legend snapshot', () => {
  assert.deepEqual(snapFishing(), readSnap('fishing-legend'));
  assert.deepEqual(
    defaultFishingMapLegendRows(FIXED_FISH_COUNTS).map((r) => r.id),
    readSnap('fishing-legend-ids'),
  );
});

test('weather legend snapshot', async () => {
  assert.deepEqual(await snapWeather(), readSnap('weather-legend'));
});

test('community legend snapshot with no objects', () => {
  assert.deepEqual(snapCommunityEmpty(), readSnap('community-legend-empty'));
});

test('legend snapshot ids are registered legend rows for each map', async () => {
  const snapIds = (rows: LegendSnapRow[]) => rows.map((row) => row.id);
  const assertSubset = (mapId: 'backcountry' | 'fishing' | 'weather', ids: string[]) => {
    const registry = new Set(mapLayerRegistryLegendRowIds(mapId));
    for (const id of ids) assert.ok(registry.has(id), `${mapId} snapshot id not in registry: ${id}`);
  };
  assertSubset('backcountry', snapIds(snapBackcountry()));
  assertSubset('fishing', snapIds(snapFishing()));
  assertSubset('weather', snapIds(await snapWeather()));
});