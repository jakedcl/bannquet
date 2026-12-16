import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { fishingStaticStationKindVisible } from '@/lib/maps/fishing-static-water-stations-layer';

describe('fishing static station layer visibility', () => {
  test('hidden when legend enabled set is empty', () => {
    const off = new Set<string>();
    assert.equal(fishingStaticStationKindVisible(off, 'tide_station'), false);
    assert.equal(fishingStaticStationKindVisible(off, 'harbor_met'), false);
    assert.equal(fishingStaticStationKindVisible(off, 'harbor_water_level'), false);
  });

  test('hidden when enabled is undefined', () => {
    assert.equal(fishingStaticStationKindVisible(undefined, 'tide_station'), false);
  });

  test('catalog entry ids control tide and harbor kinds independently of ocean row', () => {
    const tidesOnly = new Set(['tide_station', 'harbor_met', 'harbor_water_level']);
    assert.equal(fishingStaticStationKindVisible(tidesOnly, 'tide_station'), true);
    assert.equal(fishingStaticStationKindVisible(tidesOnly, 'harbor_met'), true);

    const oceanAreasOnly = new Set(['ocean_fishing_area', 'artificial_reef']);
    assert.equal(fishingStaticStationKindVisible(oceanAreasOnly, 'tide_station'), false);
    assert.equal(fishingStaticStationKindVisible(oceanAreasOnly, 'harbor_met'), false);

    const both = new Set([
      'tide_station',
      'harbor_met',
      'harbor_water_level',
      'ocean_fishing_area',
      'artificial_reef',
    ]);
    assert.equal(fishingStaticStationKindVisible(both, 'tide_station'), true);
  });
});