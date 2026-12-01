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
