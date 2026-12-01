import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { nyTroutDetail, nyTroutRegulation, vtAccessDetail } from './fishing-detail';

// Recorded from gisservices.dec.ny.gov dil_water_activities layer 0 (1 Dec 2026).
const WILLOWEMOC = {
  WATER: 'Willowemoc Creek',
  MGMTCAT: 'Stocked-Extended',
  HARVESTREG: 'Trout, April 1 - October 15, Daily Limit - 3 with no more than 1 longer than 12″',
  CRREG: 'Trout, October 16 - March 31, Catch and Release only, Artificial Lures only',
  RESTRICTIONS: null,
  SCHEDULE: '1st week in May',
  TOTALTROUT: 2400,
  STOCKEDSPECIES: 'Brown Trout,',
};
const MONGAUP = { MGMTCAT: 'Wild-Quality', HARVESTREG: 'Trout, April 1 - October 15, Daily Limit - 3', CRREG: null, RESTRICTIONS: 'Use or possession of baitfish is prohibited', SCHEDULE: null, TOTALTROUT: null, STOCKEDSPECIES: null };

describe('NY trout detail', () => {
  test('stocked reach shows category, schedule, count and species', () => {
    assert.equal(nyTroutDetail(WILLOWEMOC), 'Stocked-Extended · Stocked: 1st week in May, 2,400 brown trout');
  });
  test('wild reach shows only the category', () => {
    assert.equal(nyTroutDetail(MONGAUP), 'Wild-Quality');
  });
  test('regulation text joins harvest, catch-and-release and restrictions', () => {
    assert.ok(nyTroutRegulation(WILLOWEMOC).includes('Catch and Release only'));
    assert.equal(
      nyTroutRegulation(MONGAUP),
      'Trout, April 1 - October 15, Daily Limit - 3 Use or possession of baitfish is prohibited',
    );
    assert.equal(nyTroutRegulation({}), '');
  });
});

describe('VT access detail', () => {
  test('Red Mill, Batten Kill: type, species, no ramp', () => {
    const detail = vtAccessDetail({ AccessType: 'Boating/Fishing', RampType: 'None', Dock: 'No', BrookTrout: 'Yes', BrownTrout: 'Yes', RainbowTrout: 'No' });
    assert.equal(detail, 'Boating/Fishing · Dock: no · brook trout, brown trout');
  });
  test('ramp type and species cap', () => {
    const detail = vtAccessDetail({
      AccessType: 'Boating', RampType: 'Concrete plank', Dock: 'Yes',
      BrookTrout: 'Yes', BrownTrout: 'Yes', RainbowTrout: 'Yes', LakeTrout: 'Yes', LandlockedSalmon: 'Yes',
      SmallmouthBass: 'Yes', LargemouthBass: 'Yes', Walleye: 'Yes',
    });
    assert.equal(detail, 'Boating · Concrete plank ramp · Dock: yes · brook trout, brown trout, rainbow trout, lake trout, landlocked salmon, smallmouth bass and 2 more');
  });
  test('empty attributes give an empty line', () => {
    assert.equal(vtAccessDetail({}), '');
  });
});

import {
  nhAccessDetail,
  nhAccessKind,
  nhLakeClass,
  nhLakeDepthNote,
  nhLakeGuideDetail,
  nhLakeSpeciesDisplay,
  vtFacilityDetail,
  vtFamilyFishingDetail,
} from './fishing-detail';

// Recorded from the NH Freshwater Fishing Guide and VT ANR Atlas layers 51 and 53 (1 Dec 2026).
describe('NH lake guide', () => {
  test('classes map to fill classes; blank is left off', () => {
    assert.equal(nhLakeClass({ FISHERY: 'Coldwater' })?.lakeClass, 'cold');
    assert.equal(nhLakeClass({ FISHERY: 'Warmwater' })?.lakeClass, 'warm');
    assert.equal(nhLakeClass({ FISHERY: 'Cold/Warm' })?.lakeClass, 'mixed');
    assert.equal(nhLakeClass({ FISHERY: ' ' }), null);
    assert.equal(nhLakeClass({}), null);
  });
  test('detail has class, size, access and state note, and no species codes', () => {
    const detail = nhLakeGuideDetail({ FISHERY: 'Coldwater', ACRES: 1.125, ACCESS: 'shorebank', NOTES1: 'Stocked; trout pond, fly-fishing only', SPECIES: 'EBT' });
    assert.equal(detail, 'Coldwater fishery · 1 acre · Access: shorebank · Stocked; trout pond, fly-fishing only');
    assert.ok(!detail.includes('EBT'));
  });
  test('dashboard species column keeps the guide code label only', () => {
    assert.equal(nhLakeSpeciesDisplay({ SPECIES: 'EBT' }), 'EBT (guide code)');
    assert.equal(nhLakeSpeciesDisplay({}), null);
  });
  test('depth note uses NH guide fields only', () => {
    assert.equal(nhLakeDepthNote({ DEPTHAVG: 12.4, DEPTHMAX: 30.2 }), 'Depth avg 12 ft, max 30 ft (NH guide)');
  });
  test('access kind respects ramp fields', () => {
    assert.equal(nhAccessKind({ RAMP: 'Concrete' }), 'boat_launch');
    assert.equal(nhAccessKind({ RAMP: 'N' }), 'fishing_access');
    assert.equal(nhAccessDetail({ ACCESS_TYP: 'Carry-in', RAMP: 'Gravel', DOCK: 'Y' }), 'Access: Carry-in · Boat ramp · Dock');
  });
});

describe('VT facilities and family fishing', () => {
  test('facility says it is not a fishing spot', () => {
    const detail = vtFacilityDetail({ Address: '1 National Life Drive, Davis 2', Town: 'Montpelier' });
    assert.equal(detail, '1 National Life Drive, Davis 2, Montpelier · Facility location only, not a fishing access point');
  });
  test('family site shows address and town', () => {
    assert.equal(vtFamilyFishingDetail({ StreetAddress: '3410 US Route 2 North', Town: 'Alburg' }), '3410 US Route 2 North, Alburg');
  });
});
