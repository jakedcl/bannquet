import assert from 'node:assert/strict';
import { afterEach, describe, test } from 'node:test';
import { queryArcgisGeoJson } from '@/lib/backcountry/arcgis-geojson';
import { maOfbaDetail, maOfbaKind, maStockingStatus } from './fishing-detail';
import { FISHING_BERKSHIRES_TEST_BBOX } from './fishing-gis-types';
import { loadMaFishing } from './ma-fishing';

// Recorded from the MassWildlife OFBA and stocking layers (1 Dec 2026).
const HIGHLAND = { FACILITY_TYPE: 'C', RAMPTYPE: 'Cartop', PARKING: '8 Car', FEE: 'Yes', RESTRICTED: 'Yes', COMMENTS: 'Cartop/electric Motors Only', COASTAL_ACCESS: 'No', BARRIER_FREE: null };
const OAK_BLUFFS = { FACILITY_TYPE: 'E', RAMPTYPE: 'Other', COASTAL_ACCESS: 'Yes' };
const BASS_RIVER = { FACILITY_TYPE: 'A,E,F', RAMPTYPE: 'Concrete', PARKING: '16 Trailer - 10 Car', COASTAL_ACCESS: 'Yes', BARRIER_FREE: 'Yes' };
const SHORE_ONLY = { FACILITY_TYPE: 'F', RAMPTYPE: null };

// 30 Sep 2026 22:00 UTC, as stored; "now" is 1 Dec 2026.
const NOW = Date.UTC(2026, 11, 1, 15, 0);
const STOCKED_DATE = 1790805600000;

describe('MassWildlife access sites', () => {
  test('a type code containing E is a pier, even if it also has a ramp', () => {
    assert.equal(maOfbaKind(OAK_BLUFFS), 'fishing_pier');
    assert.equal(maOfbaKind(BASS_RIVER), 'fishing_pier');
  });
  test('a ramp without a pier is a boat launch; neither is plain access', () => {
    assert.equal(maOfbaKind(HIGHLAND), 'boat_launch');
    assert.equal(maOfbaKind(SHORE_ONLY), 'fishing_access');
  });
  test('detail is plain words and leaves the unexplained fish codes off', () => {
    assert.equal(maOfbaDetail(HIGHLAND), 'Cartop access · Cartop ramp · Parking: 8 Car · Fee · Restricted use · Cartop/electric Motors Only');
    assert.equal(
      maOfbaDetail(BASS_RIVER),
      'General access, Sport fishing pier, Shore fishing area · Concrete ramp · Parking: 16 Trailer - 10 Car · Coastal · Barrier free',
    );
    assert.ok(!maOfbaDetail({ ...HIGHLAND, FISH_CODES: '1,2,3' }).includes('1,2,3'));
  });
});

describe('MassWildlife stocking status', () => {
  test('a dated record on the plan is "already stocked", with the date', () => {
    const status = maStockingStatus({ Planned: 'Y', Stocked_Date_min: STOCKED_DATE, Season: 'Both', join_count: 1 }, NOW);
    assert.equal(status?.kind, 'stocked_water');
    assert.equal(status?.detail, 'Stocked Sep 30, 2026 (earliest this season) · Spring and fall water');
  });
  test('more than one recorded stocking is said so', () => {
    const status = maStockingStatus({ Planned: 'Y', Stocked_Date_min: STOCKED_DATE, Season: 'Both', join_count: 3 }, NOW);
    assert.ok(status?.detail.includes('3 stockings recorded'));
  });
  test('on the plan with no date is "planned, not yet stocked" and never says stocked', () => {
    const status = maStockingStatus({ Planned: 'Y', Stocked_Date_min: null, Season: 'Spring' }, NOW);
    assert.equal(status?.kind, 'stocking_planned');
    assert.equal(status?.detail, "On this season's plan, not yet stocked · Spring water");
    assert.ok(!/^Stocked/.test(status?.detail ?? ''));
  });
  test('a date still in the future is planned, not stocked', () => {
    const status = maStockingStatus({ Planned: 'Y', Stocked_Date_min: NOW + 5 * 86_400_000, Season: 'Both' }, NOW);
    assert.equal(status?.kind, 'stocking_planned');
    assert.ok(status?.detail.startsWith('Planned for '));
  });
  test('not on this season\'s plan is left off the map', () => {
    assert.equal(maStockingStatus({ Planned: 'N', Stocked_Date_min: null, Season: 'Spring' }, NOW), null);
    assert.equal(maStockingStatus({}, NOW), null);
  });
});

describe('ArcGIS query failures', () => {
  const realFetch = globalThis.fetch;
  afterEach(() => { globalThis.fetch = realFetch; });
  const base = {
    serviceRoot: 'https://example.invalid/FeatureServer',
    layerId: 0,
    where: '1=1',
    outFields: '*',
    tuning: { zoom: 11, bbox: null },
    bbox: null,
  };

  test('by default a failing host returns an empty list (old behaviour for other layers)', async () => {
    globalThis.fetch = async () => new Response('nope', { status: 500 });
    assert.deepEqual(await queryArcgisGeoJson(base), []);
  });
  test('with throwOnError a failing host throws, so the route can skip caching it', async () => {
    globalThis.fetch = async () => new Response('nope', { status: 500 });
    await assert.rejects(queryArcgisGeoJson({ ...base, throwOnError: true }));
    globalThis.fetch = async () => Response.json({ error: { code: 400 } });
    await assert.rejects(queryArcgisGeoJson({ ...base, throwOnError: true }));
  });
});

const hasNetwork = process.env.CI !== 'true' || process.env.FISHING_LIVE_TEST === '1';

describe('MA fishing loader (live)', { skip: !hasNetwork }, () => {
  test('Berkshires: trout streams, access and dated stocking, each with a source note', async () => {
    const body = await loadMaFishing({ bbox: FISHING_BERKSHIRES_TEST_BBOX, zoom: 11 });
    assert.ok((body.counts.trout_stream ?? 0) > 100);
    assert.ok((body.counts.boat_launch ?? 0) >= 1);
    assert.ok((body.counts.stocked_water ?? 0) + (body.counts.stocking_planned ?? 0) >= 1);
    for (const f of body.features) {
      assert.ok(f.properties.sourceNote, `${f.properties.kind} ${f.properties.name} has no source note`);
      assert.equal(f.properties.state, 'MA');
    }
    for (const f of body.features.filter((x) => x.properties.kind === 'stocked_water')) {
      assert.match(f.properties.detail ?? '', /^Stocked [A-Z][a-z]{2} \d{1,2}, \d{4}/);
    }
  });
  test('Cape Cod: piers draw as piers, and it is not cut off by the state box', async () => {
    const body = await loadMaFishing({ bbox: '-70.5,41.55,-70.0,41.8', zoom: 11 });
    assert.ok((body.counts.fishing_pier ?? 0) >= 1);
    assert.ok((body.counts.boat_launch ?? 0) >= 1);
  });
  test('outside Massachusetts is empty', async () => {
    const body = await loadMaFishing({ bbox: '-74.05,44.15,-73.65,44.45', zoom: 11 });
    assert.equal(body.features.length, 0);
  });
});
