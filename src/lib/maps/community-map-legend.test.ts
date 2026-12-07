import assert from 'node:assert/strict';
import test from 'node:test';
import type { MapGroup } from '@/lib/activities';
import type { ItemKind } from '@/lib/maps/map-explore';
import type { MapObject } from '@/lib/maps/objects/types';
import {
  buildCommunityMapLegendRows,
  communityMapLegendRowChecked,
  communityMapLegendSwatch,
  defaultCommunityMapLegendRows,
} from './community-map-legend';

function obj(
  partial: Partial<MapObject> & { type: string; id: string; status?: string | null },
): MapObject {
  return {
    name: partial.id,
    locationKind: 'point',
    geometry: { kind: 'point', lng: -74, lat: 44 },
    parentPlaceId: null,
    source: 'test',
    link: '/',
    status: partial.status ?? null,
    linkOnly: false,
    updatedAt: null,
    ...partial,
  };
}

const SAMPLE_OBJECTS: MapObject[] = [
  obj({ id: 'p1', type: 'photo' }),
  obj({ id: 'r1', type: 'route', status: 'hike' }),
  obj({ id: 'r2', type: 'route', status: 'bike' }),
  obj({ id: 'n1', type: 'pin', status: 'Campsite' }),
  obj({ id: 'n2', type: 'pin', status: 'Parking' }),
];

test('communityMapLegendSwatch uses line styles for route groups', () => {
  const foot = communityMapLegendSwatch('route-group:foot');
  assert.equal(foot.kind, 'line');
  if (foot.kind === 'line') assert.equal(foot.dashed, true);
  const bike = communityMapLegendSwatch('route-group:bike');
  if (bike.kind === 'line') assert.equal(bike.dashed, false);
});

test('buildCommunityMapLegendRows flattens route and pin subtypes', () => {
  const rows = defaultCommunityMapLegendRows(SAMPLE_OBJECTS);
  assert.deepEqual(
    rows.map((r) => r.id),
    ['photos', 'route-group:bike', 'route-group:foot', 'pin:Campsite', 'pin:Parking'],
  );
  assert.equal(rows.every((r) => r.checked), true);
});

test('single route group collapses to one Routes row', () => {
  const onlyHike = SAMPLE_OBJECTS.filter((o) => o.id !== 'r2');
  const rows = defaultCommunityMapLegendRows(onlyHike);
  assert.deepEqual(rows.map((r) => r.id).filter((id) => id.includes('route')), ['routes']);
});

test('communityMapLegendRowChecked mirrors explore filters', () => {
  const allOn = { kinds: [] as ItemKind[], groups: [] as MapGroup[], pinKinds: [] as string[], query: '' };
  assert.equal(communityMapLegendRowChecked('photos', allOn), true);

  const photosOnly = { kinds: ['photo' as ItemKind], groups: [] as MapGroup[], pinKinds: [] as string[], query: '' };
  assert.equal(communityMapLegendRowChecked('photos', photosOnly), true);
  assert.equal(communityMapLegendRowChecked('route-group:bike', photosOnly), false);

  const routesFootOnly = {
    kinds: ['route' as ItemKind],
    groups: ['foot' as MapGroup],
    pinKinds: [] as string[],
    query: '',
  };
  assert.equal(communityMapLegendRowChecked('route-group:foot', routesFootOnly), true);
  assert.equal(communityMapLegendRowChecked('route-group:bike', routesFootOnly), false);
});

test('buildCommunityMapLegendRows reflects filter state on checked', () => {
  const filters = {
    kinds: ['route' as ItemKind],
    groups: ['bike' as MapGroup],
    pinKinds: [] as string[],
    query: '',
  };
  const rows = buildCommunityMapLegendRows(SAMPLE_OBJECTS, filters);
  const bike = rows.find((r) => r.id === 'route-group:bike');
  const foot = rows.find((r) => r.id === 'route-group:foot');
  assert.equal(bike?.checked, true);
  assert.equal(foot?.checked, false);
});
