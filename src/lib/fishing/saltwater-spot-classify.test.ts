import assert from 'node:assert/strict';
import test from 'node:test';
import type { FishingGisProperties } from '@/lib/fishing/fishing-gis-types';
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
      detail: 'Hope, ME · Owner: KNOX COUNTY F&G · Ramp: Concrete · Tide: Freshwater',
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

  const partTide = await classifySaltwaterGisSpot(
    'boat_launch',
    props({
      kind: 'boat_launch',
      source: 'me',
      state: 'ME',
      sourceNote: SALTWATER_GIS_SOURCE_NOTES.meLaunch,
      sourceWaterType: 'Part-Tide Ramp',
    }),
    44.0,
    -69.5,
  );
  assert.equal(partTide !== 'map_only' && partTide !== 'not_saltwater_layer' && 'class' in partTide && partTide.class, 'saltwater');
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
      detail: 'Cartop Access · Concrete ramp · Parking: 8 Car',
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
      detail: 'Sport Fishing Pier · Coastal',
    }),
    41.5,
    -70.6,
  );
  assert.equal(coastal !== 'map_only' && coastal !== 'not_saltwater_layer' && 'class' in coastal && coastal.class, 'saltwater');
});

test('NJ Close to Home and CT launches are freshwater program layers', async () => {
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
  );
  assert.equal(njLake !== 'map_only' && njLake !== 'not_saltwater_layer' && 'class' in njLake && njLake.class, 'freshwater');

  const ctLaunch = await classifySaltwaterGisSpot(
    'boat_launch',
    props({
      kind: 'boat_launch',
      source: 'ct',
      state: 'CT',
      sourceNote: SALTWATER_GIS_SOURCE_NOTES.ctLaunch,
      name: 'Connecticut River launch',
    }),
    41.5,
    -72.5,
  );
  assert.equal(ctLaunch !== 'map_only' && ctLaunch !== 'not_saltwater_layer' && 'class' in ctLaunch && ctLaunch.class, 'freshwater');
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

  const meCoast = await classifySaltwaterGisSpot(
    'coastal_access',
    props({
      kind: 'coastal_access',
      source: 'me',
      state: 'ME',
      sourceNote: SALTWATER_GIS_SOURCE_NOTES.meCoastal,
    }),
    43.7,
    -70.2,
  );
  assert.equal(meCoast !== 'map_only' && meCoast !== 'not_saltwater_layer' && 'class' in meCoast && meCoast.class, 'saltwater');
});

test('NJ public shoreline layer stays saltwater (shoreline inventory, not Close to Home)', async () => {
  const shore = await classifySaltwaterGisSpot(
    'fishing_pier',
    props({
      kind: 'fishing_pier',
      source: 'nj',
      state: 'NJ',
      sourceNote: SALTWATER_GIS_SOURCE_NOTES.njPublic,
      name: 'Sandy Hook pier',
    }),
    40.4,
    -74.0,
  );
  assert.equal(shore !== 'map_only' && shore !== 'not_saltwater_layer' && 'class' in shore && shore.class, 'saltwater');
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
      detail: 'Fresh water · Ramp: Concrete plank ramp',
    }),
    41.9,
    -71.5,
  );
  assert.equal(fresh !== 'map_only' && fresh !== 'not_saltwater_layer' && 'class' in fresh && fresh.class, 'freshwater');
});