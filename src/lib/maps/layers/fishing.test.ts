import assert from 'node:assert/strict';
import { before, describe, test } from 'node:test';
import { primeCatalogSlicesForTests } from '@/lib/maps/related-links-test-prime';
import {
  FISHING_INTERACTIVE_LAYER_IDS,
  FISHING_LEGEND_ENTRIES,
  FISHING_LEGEND_ROWS,
  FISHING_PLACE_LAYER_IDS,
  fishingLegendRowEntries,
} from './fishing-meta';
import {
  fishingGisPopupModel,
  fishingParkingPopupModel,
  fishingPlacePopupModel,
  fishingPopupFailureModel,
  safeFishingPopupModel,
  splitFishingDetail,
} from './fishing-popup';

before(async () => {
  await primeCatalogSlicesForTests();
});

const NOW = Date.parse('2026-12-10T15:00:00Z');
const NEAR_MARCY = { lat: 44.1127, lng: -73.9237 };
const FAR_OFFSHORE = { lat: 40.0, lng: -70.0 };

describe('fishing map layer', () => {
  test('place layer ids are namespaced', () => {
    assert.ok(FISHING_PLACE_LAYER_IDS.size >= 14);
    assert.ok(FISHING_PLACE_LAYER_IDS.has('bannquet-fishing-river'));
    assert.ok(FISHING_PLACE_LAYER_IDS.has('bannquet-fishing-trout-stream'));
    assert.ok(FISHING_PLACE_LAYER_IDS.has('bannquet-fishing-fishing-access'));
    assert.ok(FISHING_INTERACTIVE_LAYER_IDS.length >= 10);
  });

  test('the paint catalog keeps every entry and has no state suffixes', () => {
    assert.equal(FISHING_LEGEND_ENTRIES.length, 35);
    assert.equal(FISHING_LEGEND_ENTRIES.find((e) => e.id === 'trout_stream')?.label, 'Trout stream');
    assert.equal(FISHING_LEGEND_ENTRIES.find((e) => e.id === 'depth')?.label, 'Lake & coastal depth');
    for (const entry of FISHING_LEGEND_ENTRIES) assert.ok(!/\((NY|VT|NH)\)/.test(entry.label), entry.label);
  });

  test('the legend is nine rows by meaning and every row carries at least one entry', () => {
    assert.deepEqual(
      FISHING_LEGEND_ROWS.map((row) => row.id),
      ['conditions', 'access', 'angler_parking', 'trout', 'stocked', 'rules', 'lakes', 'ocean', 'picks'],
    );
    for (const row of FISHING_LEGEND_ROWS) {
      assert.ok(fishingLegendRowEntries(row.id).length > 0, row.id);
      assert.ok(fishingLegendRowEntries(row.id).some((entry) => entry.id === row.swatchEntryId), row.id);
    }
  });
});

describe('fishing popups use the shared card model', () => {
  test('a state trout layer: kind label names the state, details keep detail and regs, source and links stay', () => {
    const model = fishingGisPopupModel(
      {
        kind: 'trout_stream',
        name: 'Ausable River',
        water: 'Ausable River, West Branch',
        detail: 'Wild-Quality',
        regulation: '3 trout, 9 in. minimum',
        source: 'ny-dec',
        href: '',
      },
      undefined,
      NEAR_MARCY,
      NOW,
    );
    assert.equal(model.title, 'Ausable River');
    assert.equal(model.kindLabel, 'Trout stream · NY DEC');
    assert.equal(model.subtitle, 'Ausable River, West Branch');
    assert.deepEqual(model.details, [
      'Wild-Quality',
      'Regs (check current): 3 trout, 9 in. minimum',
      'Planning use only. Do not trespass.',
    ]);
    assert.equal(model.source?.name, 'NYSDEC');
    const official = model.links.find((link) => link.label === 'Official source');
    assert.ok(official?.external && official.href.startsWith('https://'));
    // Near Mount Marcy the nearest mountain forecast is offered.
    assert.ok(model.links.some((link) => link.kind === 'mountain'));
  });

  test('a merged row keeps each state separate: wild trout water from Pennsylvania', () => {
    const model = fishingGisPopupModel({ kind: 'wild_trout', name: 'Spring Creek', source: 'pa' }, undefined, FAR_OFFSHORE, NOW);
    assert.equal(model.kindLabel, 'Wild trout water · PA Fish & Boat');
    const vt = fishingGisPopupModel({ kind: 'wild_trout', name: 'Battenkill', source: 'vt' }, undefined, FAR_OFFSHORE, NOW);
    assert.equal(vt.kindLabel, 'Wild trout water · VT ANR');
  });

  test('every state source has its own short name', () => {
    for (const source of ['ny-dec', 'vt', 'nh', 'ma', 'pa', 'ct', 'nj', 'ri', 'me', 'coops', 'coops-harbor', 'usgs-extra']) {
      const model = fishingGisPopupModel({ kind: 'fishing_access', name: 'Ramp', source }, undefined, FAR_OFFSHORE, NOW);
      assert.ok(model.kindLabel.includes(' · '), source);
    }
  });

  test('falls back to the kind label for a nameless feature', () => {
    assert.equal(fishingGisPopupModel({ kind: 'boat_launch', source: 'vt' }, undefined, FAR_OFFSHORE, NOW).title, 'Boat launch');
  });

  test('the source note is the source credit when a feature has one', () => {
    const model = fishingGisPopupModel(
      { kind: 'lake_guide', name: 'Hoyt Pond', source: 'nh', sourceNote: 'NH Fish & Game Freshwater Fishing Guide, 2026' },
      undefined,
      FAR_OFFSHORE,
      NOW,
    );
    assert.equal(model.source?.name, 'NH Fish & Game Freshwater Fishing Guide, 2026');
  });

  test('tide station: next tide is a Predicted reading, the rest stays in details, links to the station page', () => {
    const model = fishingGisPopupModel(
      {
        kind: 'tide_station',
        name: 'Sandy Hook',
        source: 'coops',
        objectId: '8531680',
        sourceNote: 'NOAA CO-OPS tide predictions, read 2026-12-10',
        detail: 'Next tide: High Thu 4:12 PM · 5.2 ft · Water temp: 45 °F, read 2026-12-10 10:00',
      },
      'coops-tide-8531680',
      { lat: 40.467, lng: -74.009 },
      NOW,
    );
    assert.equal(model.kindLabel, 'NOAA tide station · NOAA CO-OPS');
    assert.deepEqual(model.reading, { value: 'High Thu 4:12 PM · 5.2 ft', label: 'Next tide', tag: 'Predicted', age: null });
    assert.ok(model.details?.includes('Water temp: 45 °F, read 2026-12-10 10:00'));
    assert.ok(!model.details?.some((line) => line.startsWith('Next tide')));
    assert.equal(model.links[0].href, '/fishing/saltwater/station/8531680');
    assert.equal(model.source?.name, 'NOAA CO-OPS tide predictions, read 2026-12-10');
  });

  test('extra USGS gauge: flow is a Measured reading with its age and links to the gauge page', () => {
    const model = fishingGisPopupModel(
      {
        kind: 'usgs_flow',
        name: 'Esopus Creek',
        source: 'usgs-extra',
        objectId: '01362500',
        href: 'https://waterdata.usgs.gov/monitoring-location/USGS-01362500/',
        detail: 'Flow 320 cfs · USGS, read 2026-12-10 14:00 UTC',
        sourceNote: 'USGS Water Data, read 2026-12-10T14:00:00+00:00',
      },
      undefined,
      { lat: 42.0, lng: -74.4 },
      NOW,
    );
    assert.deepEqual(model.reading, { value: '320 cfs', label: 'River flow', tag: 'Measured', age: '1 hour ago' });
    assert.deepEqual(model.details?.slice(0, 1), ['USGS, read 2026-12-10 14:00 UTC']);
    assert.equal(model.links[0].href, '/fishing/01362500');
  });

  test('a gauge with no current flow has no reading and says why', () => {
    const model = fishingGisPopupModel(
      {
        kind: 'usgs_flow',
        name: 'Quiet Creek',
        source: 'usgs-extra',
        objectId: '01',
        detail: 'No current flow reading — USGS may be ice-affected or the gage is offline.',
        sourceNote: 'USGS Water Data — reading missing or stale',
      },
      undefined,
      FAR_OFFSHORE,
      NOW,
    );
    assert.equal(model.reading, undefined);
    assert.equal(model.details?.[0], 'No current flow reading — USGS may be ice-affected or the gage is offline.');
  });

  test('harbor water level: observed is Measured with its age, the difference is labelled Calculated', () => {
    const model = fishingGisPopupModel(
      {
        kind: 'harbor_water_level',
        name: 'The Battery',
        source: 'coops-harbor',
        objectId: '8518750',
        detail:
          'Observed water level (measured): 3.21 ft MLLW · Predicted water level at same time: 3.09 ft MLLW · Observed minus predicted: +0.12 ft · Observation time: 2026-12-10 09:42',
      },
      'harbor_water_level-8518750',
      { lat: 40.7, lng: -74.01 },
      NOW,
    );
    assert.equal(model.reading?.value, '3.21 ft MLLW');
    assert.equal(model.reading?.tag, 'Measured');
    assert.equal(model.reading?.age, '18 min ago');
    assert.ok(model.details?.includes('Predicted water level at same time: 3.09 ft MLLW'));
    assert.ok(model.details?.includes('Calculated: observed minus predicted +0.12 ft'));
    assert.ok(model.details?.includes('Observation time: 2026-12-10 09:42'));
  });

  test('harbor met with no wind reading keeps every line and shows no reading', () => {
    const model = fishingGisPopupModel(
      {
        kind: 'harbor_met',
        name: 'Bergen Point',
        source: 'coops-harbor',
        objectId: '8519483',
        detail: 'Wind (measured): Not reported by this station · Air temp (measured): 41.0 °F · Barometric pressure (measured): — mb',
      },
      undefined,
      { lat: 40.64, lng: -74.14 },
      NOW,
    );
    assert.equal(model.reading, undefined);
    assert.equal(model.details?.length, 4);
  });

  test('splitFishingDetail keeps a line whole when it holds its own separator', () => {
    assert.deepEqual(splitFishingDetail('Next tide: Low Thu 9:00 AM · 0.4 ft · Water temp: 40 °F'), [
      'Next tide: Low Thu 9:00 AM · 0.4 ft',
      'Water temp: 40 °F',
    ]);
  });

  test('extra USGS gauge pin does not link to a Bannquet gauge page', () => {
    const model = fishingPlacePopupModel(
      {
        kind: 'River',
        name: 'Unknown creek',
        status: 'Normal',
        href: 'https://waterdata.usgs.gov/monitoring-location/USGS-99999999/',
        site: '99999999',
        external: 'true',
      },
      NEAR_MARCY,
    );
    assert.equal(model.links.some((link) => link.label === 'Gauge page'), false);
  });

  test('river gauge pin: links to its gauge page and calls the verdict calculated', () => {
    const model = fishingPlacePopupModel(
      { kind: 'River', name: 'Esopus Creek', status: 'Normal, near the median, steady', href: '/fishing/01362500', site: '01362500', external: 'false' },
      NEAR_MARCY,
    );
    assert.equal(model.kindLabel, 'River gauge');
    assert.equal(model.links[0].href, '/fishing/01362500');
    assert.equal(model.links[0].label, 'Gauge page');
    assert.ok(model.details?.includes('Flow vs typical for this date (calculated): Normal, near the median, steady'));
    assert.ok(model.details?.includes('USGS flow when current; verdict compares to typical for this date.'));
    assert.equal(model.source?.name, 'USGS Water Data');
    assert.equal(model.reading, undefined);
  });

  test('river gauge pin with a flow reading shows it as a Measured reading with its age', () => {
    const flowAt = new Date(Date.now() - 20 * 60000).toISOString();
    const model = fishingPlacePopupModel(
      { kind: 'River', name: 'Esopus Creek', status: 'Normal', href: '/fishing/01362500', site: '01362500', external: 'false', flow: '1,240 cfs', flowAt },
      NEAR_MARCY,
    );
    assert.equal(model.reading?.value, '1,240 cfs');
    assert.equal(model.reading?.tag, 'Measured');
    assert.ok(model.reading?.age);
    assert.ok(model.details?.includes('Flow vs typical for this date (calculated): Normal'));
  });

  test('stocking pin: the status is a Reported reading and an outside site is an external link', () => {
    const model = fishingPlacePopupModel(
      { kind: 'Stocking', name: 'Mirror Lake', status: 'Stocked May 3', href: 'https://example.com/stocking', external: 'true' },
      NEAR_MARCY,
    );
    assert.deepEqual(model.reading, { value: 'Stocked May 3', label: 'Stocking', tag: 'Reported', age: null });
    const site = model.links.find((link) => link.label === 'Site');
    assert.equal(site?.external, true);
  });

  test('parking: place, road, number, stocked, trout, and every outside link are kept', () => {
    const model = fishingParkingPopupModel(
      {
        name: 'Ausable Parking',
        town: 'Wilmington',
        county: 'Essex',
        road: 'Route 86',
        parkingNumber: '12',
        stocked: 'Yes',
        troutPresent: 'Brown',
        mapHref: 'https://example.com/map.pdf',
        rulesHref: 'https://example.com/rules',
        href: 'https://example.com/listing',
        source: 'ny-dec',
      },
      NEAR_MARCY,
    );
    assert.equal(model.kindLabel, 'Fishing parking · NY DEC');
    assert.deepEqual(model.details, ['Wilmington, Essex', 'Route 86', 'Parking 12', 'Stocked: Yes', 'Trout present: Brown']);
    assert.deepEqual(
      model.links.filter((link) => link.external).map((link) => link.label),
      ['PDF map', 'Special regulations', 'NYSDEC'],
    );
  });

  test('a popup that cannot be built says so instead of showing nothing', () => {
    const model = safeFishingPopupModel(() => {
      throw new Error('bad feature');
    });
    assert.deepEqual(model, fishingPopupFailureModel());
    assert.ok(model.title && model.kindLabel && model.note);
  });
});
