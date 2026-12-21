import assert from 'node:assert/strict';
import test from 'node:test';
import { snowGroundRowsExcludingLivePicks } from '@/components/mountain-weather/PlaceSnowGroundStationList';
import type { SnowGroundReading } from '@/lib/mountain-weather/snow-types';

function row(id: string, key: string): SnowGroundReading {
  return {
    stationId: id,
    name: id,
    operator: 'Test',
    relay: null,
    kind: 'measured',
    distanceMi: 1,
    elevationFt: 1000,
    elevationDiffFt: -100,
    observedAt: null,
    observedAtEt: null,
    ageMinutes: 60,
    stale: false,
    source: 'NOHRSC',
    fields: [{ label: 'Snow depth', value: '10 in', element: 'snowdepth' }],
    href: null,
    sourceHref: null,
    dedupeKey: key,
  };
}

test('snowGroundRowsExcludingLivePicks drops live weather picks only', () => {
  const all = [row('SUMMIT', 'live:SUMMIT'), row('PINKHAM', 'bind:PINKHAM')];
  const filtered = snowGroundRowsExcludingLivePicks(all, new Set(['SUMMIT']));
  assert.equal(filtered.length, 1);
  assert.equal(filtered[0].stationId, 'PINKHAM');
});