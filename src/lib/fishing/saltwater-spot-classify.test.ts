import assert from 'node:assert/strict';
import test from 'node:test';
import type { FishingGisProperties } from '@/lib/fishing/fishing-gis-types';
import type { NhdSalinityResult } from '@/lib/fishing/nhd-water-salinity';
import {
  classifySaltwaterGisSpot,
  SALTWATER_GIS_SOURCE_NOTES,
} from '@/lib/fishing/saltwater-spot-classify';
import { fishingCoopsActiveForBbox } from '@/lib/fishing/fishing-coastal-bbox';

function props(partial: Partial<FishingGisProperties> & Pick<FishingGisProperties, 'kind' | 'source' | 'state'>): FishingGisProperties {
  return {
    name: 'Test',
    href: 'https://example.test',
    objectId: '1',
    ...partial,
  };
}

const freshLake: NhdSalinityResult = {
  hits: [{ layerId: 10, ftype: 'Lake/Pond', fcode: null, name: 'Test Pond' }],
  salinity: 'freshwater',
  reason: 'USGS NHD Lake/Pond within 200 m',
};

const estuary: NhdSalinityResult = {
  hits: [{ layerId: 10, ftype: 'Estuary', fcode: null, name: null }],
  salinity: 'saltwater',
  reason: 'USGS NHD Estuary within 200 m',
};

const inconclusive: NhdSalinityResult = {
  hits: [{ layerId: 6, ftype: 'Stream/River', fcode: null, name: null }],
  salinity: null,
  reason: 'USGS NHD stream/river near point (tidal status unknown)',
};

test('Maine boat launches use TIDE_COMBO, not map viewport heuristics', async () => {
  const rangeleyLon = -70.65;
  const rangeleyLat = 44.96;
  assert.equal(
    fishingCoopsActiveForBbox(`${rangeleyLon - 0.02},${rangeleyLat - 0.02},${rangeleyLon + 0.02},${rangeleyLat + 0.02}`),
    true,
    'viewport helper is true for inland Maine (the old bug)',
  );

  const alford = await classifySaltwaterGisSpot(
    'boat_launch',
    props({
      kind: 'boat_launch',
      source: 'me',
      state: 'ME',
      sourceNote: SALTWATER_GIS_SOURCE_NOTES.meLaunch,
      sourceWaterType: 'Freshwater',
      name: 'Alford Lake Boat Launch',
    }),
    44.2,
    -69.1,
  );
  assert.equal(alford !== 'map_only' && alford !== 'not_saltwater_layer' && 'class' in alford && alford.class, 'freshwater');

  const tidal = await classifySaltwaterGisSpot(
    'boat_launch',
    props({
      kind: 'boat_launch',
      source: 'me',
      state: 'ME',
      sourceNote: SALTWATER_GIS_SOURCE_NOTES.meLaunch,
      sourceWaterType: 'All-Tide Ramp',
      name: 'Casco Bay launch',
    }),
    43.65,
    -70.25,
  );
  assert.equal(tidal !== 'map_only' && tidal !== 'not_saltwater_layer' && 'class' in tidal && tidal.class, 'saltwater');
});

test('Massachusetts OFBA uses COASTAL_ACCESS', async () => {
  const inland = await classifySaltwaterGisSpot(
    'boat_launch',
    props({
      kind: 'boat_launch',
      source: 'ma',
      state: 'MA',
      sourceNote: SALTWATER_GIS_SOURCE_NOTES.maOfba,
      sourceWaterType: 'No',
    }),
    42.3,
    -73.2,
  );
  assert.equal(inland !== 'map_only' && inland !== 'not_saltwater_layer' && 'class' in inland && inland.class, 'freshwater');

  const coastal = await classifySaltwaterGisSpot(
    'fishing_pier',
    props({
      kind: 'fishing_pier',
      source: 'ma',
      state: 'MA',
      sourceNote: SALTWATER_GIS_SOURCE_NOTES.maOfba,
      sourceWaterType: 'Yes',
    }),
    41.5,
    -70.6,
  );
  assert.equal(coastal !== 'map_only' && coastal !== 'not_saltwater_layer' && 'class' in coastal && coastal.class, 'saltwater');
});

test('NJ Close to Home and CT launches use NHD when no source salinity field', async () => {
  const njLake = await classifySaltwaterGisSpot(
    'boat_launch',
    props({
      kind: 'boat_launch',
      source: 'nj',
      state: 'NJ',
      sourceNote: SALTWATER_GIS_SOURCE_NOTES.njCloseToHome,
      name: 'Alcyon Lake',
    }),
    39.79,
    -75.07,
    undefined,
    freshLake,
  );
  assert.equal(njLake !== 'map_only' && njLake !== 'not_saltwater_layer' && 'class' in njLake && njLake.class, 'freshwater');

  const ctCoastalLaunch = await classifySaltwaterGisSpot(
    'boat_launch',
    props({
      kind: 'boat_launch',
      source: 'ct',
      state: 'CT',
      sourceNote: SALTWATER_GIS_SOURCE_NOTES.ctLaunch,
      name: 'Thames River launch',
    }),
    41.35,
    -72.09,
    undefined,
    estuary,
  );
  assert.equal(
    ctCoastalLaunch !== 'map_only' && ctCoastalLaunch !== 'not_saltwater_layer' && 'class' in ctCoastalLaunch && ctCoastalLaunch.class,
    'saltwater',
  );

  const ctInlandDefault = await classifySaltwaterGisSpot(
    'boat_launch',
    props({
      kind: 'boat_launch',
      source: 'ct',
      state: 'CT',
      sourceNote: SALTWATER_GIS_SOURCE_NOTES.ctLaunch,
      name: 'Inland pond',
    }),
    41.9,
    -73.2,
    undefined,
    inconclusive,
  );
  assert.equal(
    ctInlandDefault !== 'map_only' && ctInlandDefault !== 'not_saltwater_layer' && 'class' in ctInlandDefault && ctInlandDefault.class,
    'freshwater',
  );
});

test('NJ public shoreline uses NHD and defaults inconclusive to shoreline saltwater', async () => {
  const inland = await classifySaltwaterGisSpot(
    'boat_launch',
    props({
      kind: 'boat_launch',
      source: 'nj',
      state: 'NJ',
      sourceNote: SALTWATER_GIS_SOURCE_NOTES.njPublic,
      name: 'Inland ramp',
    }),
    39.79,
    -75.07,
    undefined,
    freshLake,
  );
  assert.equal(inland !== 'map_only' && inland !== 'not_saltwater_layer' && 'class' in inland && inland.class, 'freshwater');

  const shoreDefault = await classifySaltwaterGisSpot(
    'fishing_pier',
    props({
      kind: 'fishing_pier',
      source: 'nj',
      state: 'NJ',
      sourceNote: SALTWATER_GIS_SOURCE_NOTES.njPublic,
      name: 'Pier on tidal creek',
    }),
    40.4,
    -74.0,
    undefined,
    inconclusive,
  );
  assert.equal(
    shoreDefault !== 'map_only' && shoreDefault !== 'not_saltwater_layer' && 'class' in shoreDefault && shoreDefault.class,
    'saltwater',
  );
});

test('Dedicated coastal layers and NJ saltwater access stay saltwater', async () => {
  const njSalt = await classifySaltwaterGisSpot(
    'coastal_access',
    props({
      kind: 'coastal_access',
      source: 'nj',
      state: 'NJ',
      sourceNote: SALTWATER_GIS_SOURCE_NOTES.njSalt,
    }),
    40.4,
    -74.0,
  );
  assert.equal(njSalt !== 'map_only' && njSalt !== 'not_saltwater_layer' && 'class' in njSalt && njSalt.class, 'saltwater');
});

test('RI access uses Wat_Ttp', async () => {
  const fresh = await classifySaltwaterGisSpot(
    'boat_launch',
    props({
      kind: 'boat_launch',
      source: 'ri',
      state: 'RI',
      sourceNote: SALTWATER_GIS_SOURCE_NOTES.riAccess,
      sourceWaterType: 'Fresh',
    }),
    41.9,
    -71.5,
  );
  assert.equal(fresh !== 'map_only' && fresh !== 'not_saltwater_layer' && 'class' in fresh && fresh.class, 'freshwater');
});