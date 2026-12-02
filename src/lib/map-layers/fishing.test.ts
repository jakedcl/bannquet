import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import {
  FISHING_INTERACTIVE_LAYER_IDS,
  FISHING_LEGEND_ENTRIES,
  FISHING_PLACE_LAYER_IDS,
  fishingLegendByGroup,
} from './fishing-meta';
import { FISHING_LEGEND_UI_ENTRIES } from './fishing-legend-controls';
import { fishingGisPopupModel } from './fishing-popup';

describe('fishing map layer', () => {
  test('place layer ids are namespaced', () => {
    assert.ok(FISHING_PLACE_LAYER_IDS.size >= 14);
    assert.ok(FISHING_PLACE_LAYER_IDS.has('bannquet-fishing-river'));
    assert.ok(FISHING_PLACE_LAYER_IDS.has('bannquet-fishing-trout-stream'));
    assert.ok(FISHING_PLACE_LAYER_IDS.has('bannquet-fishing-fishing-access'));
    assert.ok(FISHING_INTERACTIVE_LAYER_IDS.length >= 10);
  });

  test('legend lists multi-state GIS layers and depth', () => {
    assert.equal(FISHING_LEGEND_ENTRIES.length, 34);
    assert.equal(FISHING_LEGEND_UI_ENTRIES.length, 33);
    assert.equal(FISHING_LEGEND_ENTRIES.find((e) => e.id === 'trout_stream')?.label, 'Trout stream');
    assert.equal(FISHING_LEGEND_ENTRIES.find((e) => e.id === 'depth')?.label, 'Lake & coastal depth');
  });

  test('legend is grouped, keeps every entry, and has no state suffixes', () => {
    const groups = fishingLegendByGroup(FISHING_LEGEND_UI_ENTRIES);
    assert.deepEqual(groups.map((g) => g.id), ['conditions', 'access', 'lakes', 'trout', 'picks', 'regulations', 'stocking', 'saltwater']);
    assert.equal(groups.flatMap((g) => g.entries).length, FISHING_LEGEND_UI_ENTRIES.length);
    for (const entry of FISHING_LEGEND_ENTRIES) assert.ok(!/\((NY|VT|NH)\)/.test(entry.label), entry.label);
  });

  test('gis popup: title, kind, detail, regs, official link, disclaimer', () => {
    const model = fishingGisPopupModel({
      kind: 'trout_stream',
      name: 'Ausable River',
      water: 'Ausable River, West Branch',
      detail: 'Wild-Quality',
      regulation: '3 trout, 9 in. minimum',
      source: 'ny-dec',
      href: '',
    });
    assert.equal(model.title, 'Ausable River');
    assert.deepEqual(model.lines.map((l) => l.text), [
      'Trout stream',
      'Ausable River, West Branch',
      'Wild-Quality',
      'Regs (check current): 3 trout, 9 in. minimum',
    ]);
    assert.equal(model.link?.label, 'Official source');
    assert.ok(model.link?.href.startsWith('https://'));
    assert.equal(model.disclaimer, 'Planning use only. Do not trespass.');
  });

  test('gis popup falls back to the kind label for a nameless feature', () => {
    assert.equal(fishingGisPopupModel({ kind: 'boat_launch', source: 'vt' }).title, 'Boat launch');
  });

  test('popup shows the source note when a feature has one', () => {
    const model = fishingGisPopupModel({ kind: 'lake_guide', name: 'Hoyt Pond', source: 'nh', sourceNote: 'NH Fish & Game Freshwater Fishing Guide, 2026' });
    assert.ok(model.lines.some((l) => l.text === 'Source: NH Fish & Game Freshwater Fishing Guide, 2026'));
  });
});
