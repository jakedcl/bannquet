import assert from 'node:assert/strict';
import test from 'node:test';
import { slimSaltwaterRow } from '@/lib/fishing/saltwater-board-query';
import type { SaltwaterRow } from '@/lib/fishing/saltwater-rows';

const sample: SaltwaterRow = {
  id: 'test-1',
  name: 'Great Kills',
  stateLabel: 'NY',
  kind: 'Tide station',
  lat: 40.6,
  lon: -74.1,
  status: 'Open',
  county: 'Richmond',
  town: 'Staten Island',
  tide: {
    label: 'Great Kills',
    href: '/fishing/saltwater/station/great-kills',
    station: '8519436',
    external: false,
    miles: 2.1,
  },
  sensor: { label: 'Sandy Hook', href: '/fishing/saltwater/station/sandy-hook', station: 'sandy-hook', miles: 8.7 },
  sourceName: 'NOAA · CO-OPS',
  sourceHref: 'https://tidesandcurrents.noaa.gov/',
  href: null,
  external: false,
  linkOnly: false,
  search: 'great kills',
};

test('slimSaltwaterRow drops no fields the client table needs', () => {
  const wire = slimSaltwaterRow(sample);
  assert.equal(wire.id, sample.id);
  assert.equal(wire.lat, sample.lat);
  assert.ok(!('search' in wire));
  assert.equal(Object.keys(wire).length, Object.keys(slimSaltwaterRow(sample)).length);
});