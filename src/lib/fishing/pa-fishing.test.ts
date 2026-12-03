import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { layerNameDate, pickLayerByName } from '@/lib/backcountry/arcgis-layer-index';
import {
  paAccessDetail,
  paAccessKind,
  paBestFishingDetail,
  paClassADetail,
  paHatcheryDetail,
  paHatcheryHref,
  paReproductionDetail,
  paSpecialRegulation,
  paStockedDetail,
  paWildernessDetail,
} from './fishing-detail';
import { PA_PASDA_LAYERS } from './pa-fishing';

// Recorded from PASDA PAFishBoat and the PFBC access layer (1 Dec 2026).
const ACCESS_RAMP = { ACC_NAME: 'Old Route 402 Access', PIER: 'N', RAMP: 'Y', RAMP_PAVE: null, SHORE_FISH: 'Y', DOCK: 'N', FEE: 'N', OWNER: 'Bureau of Forestry', HP_FullDes: 'Electric Motors Only', Parking_Fu: 'Fewer than 10 spaces' };
const ACCESS_BEACH = { ACC_NAME: 'Smithfield Beach', PIER: 'N', RAMP: 'Y', RAMP_PAVE: 'Y', SHORE_FISH: 'Y', DOCK: 'N', FEE: 'Y', OWNER: 'National Park Service', HP_FullDes: 'Unlimited Horsepower', Parking_Fu: '10 spaces or more' };
const ACCESS_PIER = { PIER: 'Y', RAMP: 'y', RAMP_PAVE: 'y', SHORE_FISH: 'y', DOCK: 'Y', FEE: 'n', ACCESSABLE: '2' };

describe('PFBC access sites', () => {
  test('a pier wins over a ramp; a ramp without a pier is a launch; otherwise plain access', () => {
    assert.equal(paAccessKind(ACCESS_PIER), 'fishing_pier');
    assert.equal(paAccessKind(ACCESS_RAMP), 'boat_launch');
    assert.equal(paAccessKind({ PIER: 'N', RAMP: 'N', SHORE_FISH: 'Y' }), 'fishing_access');
    assert.equal(paAccessKind({ PIER: ' ', RAMP: ' ' }), 'fishing_access');
  });
  test('detail is plain words', () => {
    assert.equal(paAccessDetail(ACCESS_RAMP), 'Ramp · Shore fishing · Electric Motors Only · Parking: fewer than 10 spaces · Owner: Bureau of Forestry');
    assert.equal(paAccessDetail(ACCESS_BEACH), 'Paved ramp · Shore fishing · Unlimited Horsepower · Parking: 10 spaces or more · Fee · Owner: National Park Service');
  });
  test('pier detail says pier and ramp; unexplained access codes are left off', () => {
    const detail = paAccessDetail(ACCESS_PIER);
    assert.ok(detail.startsWith('Fishing pier · Paved ramp'));
    assert.ok(detail.includes('Dock'));
    assert.ok(!detail.includes('2'));
  });
});

describe('PFBC trout and regulation text', () => {
  test('Class A says it is wild and not stocked, with the section limits', () => {
    assert.equal(
      paClassADetail({ Fishery: 'Brook', SecUpper_1: 'HEADWATERS', SecLower_1: 'MOUTH' }),
      'Class A wild brook trout · Not stocked · From HEADWATERS to MOUTH',
    );
    assert.equal(paClassADetail({ Fishery: 'Mixed Brook/Brown' }), 'Class A wild brook and brown trout · Not stocked');
  });
  test('wilderness trout shows the year it was designated', () => {
    assert.equal(
      paWildernessDetail({ SecMgmtPro: 615254400000, SecUpper_1: 'ROCKWELL RESERVOIR DAM OUTFLOW', SecLower_1: 'MOUTH' }),
      'Wilderness trout stream, designated 1989 · From ROCKWELL RESERVOIR DAM OUTFLOW to MOUTH',
    );
  });
  test('natural reproduction says it is a finding, not a promise of fishing', () => {
    const detail = paReproductionDetail({ Limits: 'Headwaters dnst to Mouth' });
    assert.ok(detail.includes('biological finding'));
    assert.ok(detail.includes('may also be stocked'));
  });
  test('stocked sections say they are a list, never a stocking date', () => {
    const detail = paStockedDetail({ SecUpper_1: 'CONF E BR', SecLower_1: 'PA DEL STATE LINE' }, '2026');
    assert.equal(detail, 'On the 2026 trout stocking list (no stocking dates in this data) · From CONF E BR to PA DEL STATE LINE');
    assert.ok(!/Stocked on|Stocked \d/.test(detail));
  });
  test('special regulation text keeps the words and drops the internal code', () => {
    assert.equal(paSpecialRegulation({ Spec_Reg_1: 'Closed to fishing Sec Mgmt Code #62' }), 'Closed to fishing');
    assert.equal(paSpecialRegulation({ Spec_Reg_1: 'Catch-and-Release Fly-Fishing Only' }), 'Catch-and-Release Fly-Fishing Only');
    assert.equal(paSpecialRegulation({}), '');
  });
});

describe('PFBC state fish hatcheries', () => {
  const BENNER = {
    FULL_NAME: 'Benner Spring State Fish Hatchery',
    NAME: 'Benner Spring',
    COUNTY: 'Centre',
    Link: 'http://fishandboat.com/Fish/Stocking/StateFishHatcheries/Pages/BennerSpringStateFishHatchery.aspx',
    VISITOR_CE: ' ',
    TROUT: 'y',
    WARM_COOL: 'y',
    STEEL_SALM: ' ',
  };
  test('detail says hatchery, not access', () => {
    const detail = paHatcheryDetail(BENNER);
    assert.ok(detail.includes('State fish hatchery'));
    assert.ok(detail.includes('not a fishing access point'));
    assert.ok(detail.includes('Centre County'));
    assert.ok(detail.includes('Trout'));
    assert.ok(detail.includes('Warm- and cool-water fish'));
  });
  test('official hatchery page links are https', () => {
    assert.equal(
      paHatcheryHref(BENNER),
      'https://fishandboat.com/Fish/Stocking/StateFishHatcheries/Pages/BennerSpringStateFishHatchery.aspx',
    );
    assert.equal(paHatcheryHref({ Link: ' ' }), 'https://www.pa.gov/agencies/fishandboat/fishing');
  });
});

describe('PFBC Best Fishing Waters', () => {
  test('uses the state\'s own category words', () => {
    assert.equal(paBestFishingDetail({ Brown_Trou: 'Yes - Wild Trout BFW Category' }), 'Best for brown trout (wild trout)');
    assert.equal(
      paBestFishingDetail({ Brook_trou: 'Yes - Wild Trout BFW Category', Brook_Tr_1: 'Yes - Adult Trout Stocked Stream BFW Category' }),
      'Best for brook trout (wild trout); brook trout (adult trout stocked stream)',
    );
  });
  test('lakes list their fish; a bare second column without a category is left off', () => {
    assert.equal(paBestFishingDetail({ Bluegill: 'Yes', Common_Car: 'Yes', Pumpkinsee: 'Yes', Northern_P: 'Yes' }), 'Best for northern pike, bluegill, pumpkinseed, common carp');
    assert.equal(paBestFishingDetail({ Brook_Tr_1: 'Yes' }), '');
    assert.equal(paBestFishingDetail({}), '');
  });
});

describe('PASDA layer names change; the loader finds them by name', () => {
  const layers = [
    { id: 9, name: 'Class A Streams 202608' },
    { id: 35, name: 'Class A Streams 202608_pt' },
    { id: 4, name: 'Class A Streams 202401' },
    { id: 25, name: 'Trout Natural Reproduction 202608' },
    { id: 36, name: 'Trout Natural Reproduction with Tributaries 202505' },
    { id: 26, name: 'Trout Stocked Sections 2026' },
    { id: 3, name: 'Stocked Trout Waters 202603' },
    { id: 24, name: 'Hatcheries 201708' },
  ];
  const spec = (kind: string, index = 0) => PA_PASDA_LAYERS.filter((s) => s.kind === kind)[index]!;

  test('picks the newest dated layer and ignores point copies', () => {
    assert.equal(pickLayerByName(layers, PA_PASDA_LAYERS[0]!.name)?.id, 9);
  });
  test('never picks the 33,000-line "with Tributaries" layer', () => {
    assert.equal(pickLayerByName(layers, spec('trout_reproduction').name)?.id, 25);
  });
  test('matches the yearly stocked-sections layer', () => {
    assert.equal(pickLayerByName(layers, spec('stocked_stream').name)?.id, 26);
  });
  test('matches the hatcheries layer by name', () => {
    assert.equal(pickLayerByName(layers, spec('fishing_facility').name)?.id, 24);
  });
  test('a renamed or missing layer is null, so it is left off', () => {
    assert.equal(pickLayerByName([{ id: 1, name: 'Something else' }], PA_PASDA_LAYERS[0]!.name), null);
  });
  test('layer dates come from the name', () => {
    assert.equal(layerNameDate('Class A Streams 202608'), 'Aug 2026');
    assert.equal(layerNameDate('Wilderness Trout Streams 202210'), 'Oct 2022');
    assert.equal(layerNameDate('Trout Stocked Sections 2026'), '2026');
    assert.equal(layerNameDate('Hatcheries'), null);
    assert.equal(layerNameDate('Hatcheries 201708'), 'Aug 2017');
  });
  test('the heavy trout-with-tributaries layer is not in the list at all', () => {
    assert.ok(!PA_PASDA_LAYERS.some((s) => s.name.test('Trout Natural Reproduction with Tributaries 202505')));
  });
});
