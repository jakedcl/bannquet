import assert from 'node:assert/strict';
import { before, describe, test } from 'node:test';
import { primeCatalogSlicesForTests } from '@/lib/maps/related-links-test-prime';
import {
  BACKCOUNTRY_INTERACTIVE_LAYER_IDS,
  BACKCOUNTRY_LEGEND_ENTRIES,
  BACKCOUNTRY_LAYER_IDS,
  BACKCOUNTRY_POINT_KINDS,
} from './backcountry-meta';
import {
  backcountryLegendCountsFromLoad,
  backcountryLegendLayerIds,
  backcountrySiteKindsOn,
  defaultBackcountryLegendEnabled,
  toggleBackcountryLegend,
} from './backcountry-legend-controls';
import { backcountryPopupModel, backcountryPopupTitle } from './backcountry-popup';

before(async () => {
  await primeCatalogSlicesForTests();
});

describe('backcountry map layer meta', () => {
  test('layer ids are namespaced', () => {
    assert.ok(BACKCOUNTRY_LAYER_IDS.has('bannquet-backcountry-trail'));
    assert.ok(BACKCOUNTRY_LAYER_IDS.has('bannquet-backcountry-at-trail'));
    assert.ok(BACKCOUNTRY_LAYER_IDS.has('bannquet-backcountry-public-land'));
    assert.ok(BACKCOUNTRY_INTERACTIVE_LAYER_IDS.includes('bannquet-backcountry-points'));
    assert.equal(BACKCOUNTRY_INTERACTIVE_LAYER_IDS.length, 9);
  });

  test('legend has one Trails row, public land, the eight site types and park boundaries', () => {
    assert.equal(BACKCOUNTRY_LEGEND_ENTRIES.length, 12);
    assert.deepEqual(
      BACKCOUNTRY_LEGEND_ENTRIES.map((e) => e.id),
      [
        'trails',
        'challenge_peaks',
        'public_land',
        'shelter',
        'hut',
        'campsite',
        'firetower',
        'trailhead',
        'parking',
        'vista',
        'water_source',
        'park_boundary',
      ],
    );
    assert.equal(BACKCOUNTRY_LEGEND_ENTRIES.find((e) => e.id === 'trails')?.label, 'Trails');
    assert.equal(BACKCOUNTRY_POINT_KINDS.length, 8);
  });

  test('the Trails row shows and hides both the hiking trail and Appalachian Trail layers', () => {
    assert.deepEqual(backcountryLegendLayerIds('trails'), [
      'bannquet-backcountry-trail',
      'bannquet-backcountry-at-trail',
    ]);
  });

  test('trail counts from the load add up under the one row', () => {
    const counts = backcountryLegendCountsFromLoad({ trail: 40, at_trail: 2, public_land: 5, shelter: 3 });
    assert.equal(counts.trails, 42);
    assert.equal(counts.public_land, 5);
    assert.equal(counts.shelter, 3);
    assert.equal(counts.at_trail, undefined);
  });

  test('crew pin totals from the community load add to GIS viewport counts', () => {
    const counts = backcountryLegendCountsFromLoad(
      { shelter: 3, campsite: 9, trailhead: 3 },
      { campsite: 110, trailhead: 4 },
    );
    assert.equal(counts.campsite, 119);
    assert.equal(counts.trailhead, 7);
    assert.equal(counts.shelter, 3);
  });

  test('park boundaries default on', () => {
    const enabled = defaultBackcountryLegendEnabled();
    assert.equal(enabled.has('park_boundary'), true);
  });

  test('each site type turns on and off on its own', () => {
    let enabled = defaultBackcountryLegendEnabled();
    assert.deepEqual([...backcountrySiteKindsOn(enabled)].sort(), [...BACKCOUNTRY_POINT_KINDS].sort());
    enabled = toggleBackcountryLegend(enabled, 'parking');
    const kinds = backcountrySiteKindsOn(enabled);
    assert.equal(kinds.has('parking'), false);
    assert.equal(kinds.has('trailhead'), true);
    assert.equal(kinds.size, BACKCOUNTRY_POINT_KINDS.length - 1);
  });
});

describe('backcountry popup', () => {
  const MARCY = { lat: 44.1128, lng: -73.9237 };

  test('shows the kind, state, official source and link to the unified mountain page', () => {
    const model = backcountryPopupModel({
      properties: {
        kind: 'shelter',
        name: 'Lean-to',
        state: 'NY',
        source: 'ny-dec',
        href: 'https://dec.ny.gov/places/example',
      },
      ...MARCY,
    });
    assert.equal(model.kindLabel, 'Lean-to / shelter');
    assert.equal(model.title, 'Lean-to / shelter');
    assert.deepEqual(model.details, ['NY']);
    assert.equal(model.source?.href, 'https://dec.ny.gov/places/example');
    assert.ok(model.links.some((l) => l.kind === 'mountain' && l.href === '/places/mount-marcy'));
  });

  test('a named site keeps its name, and a source with no link falls back to its info page', () => {
    assert.equal(backcountryPopupTitle({ kind: 'campsite', name: 'Lake Colden' }), 'Lake Colden');
    const model = backcountryPopupModel({
      properties: { kind: 'trail', name: 'Long Path', source: 'at', state: 'NJ' },
      lat: 40,
      lng: -100,
    });
    assert.ok(model.source?.href?.startsWith('https://'));
    assert.deepEqual(model.links, []);
  });
});
