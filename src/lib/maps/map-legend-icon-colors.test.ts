import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { mapColorForActivity } from '@/lib/activities';
import {
  mapLegendIconColorsForMembers,
  mapLegendSwatchForMemberId,
} from '@/lib/maps/map-legend-icon-colors';
import { BACKCOUNTRY_KIND_PAINT } from '@/lib/maps/layers/backcountry-meta';

describe('mapLegendSwatchForMemberId', () => {
  test('backcountry camping members use map paint colors', () => {
    assert.equal(
      mapLegendSwatchForMemberId('shelter')?.kind === 'dot' &&
        (mapLegendSwatchForMemberId('shelter') as { color: string }).color,
      BACKCOUNTRY_KIND_PAINT.shelter.color,
    );
    assert.equal(
      (mapLegendSwatchForMemberId('hut') as { color: string }).color,
      BACKCOUNTRY_KIND_PAINT.hut.color,
    );
    assert.equal(
      (mapLegendSwatchForMemberId('campsite') as { color: string }).color,
      BACKCOUNTRY_KIND_PAINT.campsite.color,
    );
  });

  test('route activities use activity line colors', () => {
    const hike = mapLegendSwatchForMemberId('route-activity:hike');
    assert.equal(hike?.kind, 'line');
    assert.equal((hike as { color: string }).color, mapColorForActivity('hike'));
  });
});

describe('mapLegendIconColorsForMembers', () => {
  test('camping row lists three distinct pin colors', () => {
    const colors = mapLegendIconColorsForMembers(['shelter', 'hut', 'campsite']);
    assert.equal(colors.length, 3);
    assert.ok(new Set(colors).size === 3);
  });

  test('routes row collapses shared activity group colors', () => {
    const colors = mapLegendIconColorsForMembers([
      'route-activity:hike',
      'route-activity:walk',
      'route-activity:run',
      'route-activity:trail_run',
      'route-activity:bike',
      'route-activity:ski',
      'route-activity:snowboard',
    ]);
    assert.equal(colors.length, 4);
  });
});