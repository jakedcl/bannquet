import assert from 'node:assert/strict';
import test from 'node:test';
import type { MapGroup } from '@/lib/activities';
import { emptyFilters, passesPills, type ItemKind, type MapItem } from '@/lib/maps/map-explore';
import type { MapObject } from '@/lib/maps/objects/types';
import { PIN_KIND_LABELS, PIN_KINDS } from '@/lib/pin-kinds';
import {
  buildCommunityMapLegendRows,
  COMMUNITY_MAP_LEGEND_ID,
  communityCheckedIds,
  communityControlForLegacyId,
  communityLegacyLegendIds,
  communityMapLegendRowChecked,
  communityMapLegendSwatch,
  communityPinChips,
  defaultCommunityMapLegendRows,
  resolveCommunityLegendFilters,
} from './community-map-legend';
import { mapLegendStorageKey } from './map-legend';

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

function memoryStorage(initial: Record<string, string> = {}) {
  const data = new Map(Object.entries(initial));
  return {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => void data.set(key, value),
    removeItem: (key: string) => void data.delete(key),
  };
}

const SAMPLE_OBJECTS: MapObject[] = [
  obj({ id: 'p1', type: 'photo' }),
  obj({ id: 'r1', type: 'route', status: 'hike' }),
  obj({ id: 'r2', type: 'route', status: 'bike' }),
  obj({ id: 'n1', type: 'pin', status: 'Camp' }),
  obj({ id: 'n2', type: 'pin', status: 'Parking' }),
];

/** One pin of every kind, plus a route in every group and a photo. */
const EVERYTHING: MapObject[] = [
  obj({ id: 'p1', type: 'photo' }),
  obj({ id: 'r1', type: 'route', status: 'hike' }),
  obj({ id: 'r2', type: 'route', status: 'bike' }),
  obj({ id: 'r3', type: 'route', status: 'ski' }),
  obj({ id: 'r4', type: 'route', status: 'run' }),
  ...PIN_KINDS.map((kind) => obj({ id: `pin-${kind}`, type: 'pin', status: PIN_KIND_LABELS[kind] })),
];

test('communityMapLegendSwatch uses line styles for route groups', () => {
  const foot = communityMapLegendSwatch('route-group:foot');
  assert.equal(foot.kind, 'line');
  if (foot.kind === 'line') assert.equal(foot.dashed, true);
  const bike = communityMapLegendSwatch('route-group:bike');
  if (bike.kind === 'line') assert.equal(bike.dashed, false);
});

test('the legend lists Photos, route groups, and Pins as a parent row with indented pin kinds', () => {
  const rows = defaultCommunityMapLegendRows(SAMPLE_OBJECTS);
  assert.deepEqual(rows.map((r) => r.id), [
    'photos',
    'route-group:bike',
    'route-group:foot',
    'pins',
    'pin:Camp',
    'pin:Parking',
  ]);
  assert.deepEqual(rows.map((r) => Boolean(r.indent)), [false, false, false, false, true, true]);
  assert.equal(rows.every((r) => r.checked), true);
  const chips = communityPinChips(SAMPLE_OBJECTS, emptyFilters);
  assert.deepEqual(chips.map((c) => c.id), ['pin:Camp', 'pin:Parking']);
  assert.equal(chips.every((c) => c.checked), true);
});

test('there is a chip for every pin kind there is no summit kind', () => {
  assert.equal(PIN_KINDS.includes('summit' as never), false);
  const chips = communityPinChips(EVERYTHING, emptyFilters);
  assert.deepEqual(
    chips.map((c) => c.label),
    ['Trailhead', 'Camp', 'Water', 'View', 'Hazard', 'Put-in', 'Parking', 'Crag', 'Other'],
  );
  assert.equal(chips.length, 9);
});

test('chips only exist for pin kinds that have a pin on the map', () => {
  assert.deepEqual(communityPinChips([obj({ id: 'p1', type: 'photo' })], emptyFilters), []);
});

test('single route group collapses to one Routes row', () => {
  const onlyHike = SAMPLE_OBJECTS.filter((o) => o.id !== 'r2');
  const rows = defaultCommunityMapLegendRows(onlyHike);
  assert.deepEqual(rows.map((r) => r.id).filter((id) => id.includes('route')), ['routes']);
});

test('communityMapLegendRowChecked mirrors explore filters', () => {
  const allOn = { kinds: [] as ItemKind[], groups: [] as MapGroup[], activities: [], pinKinds: [] as string[], query: '' };
  assert.equal(communityMapLegendRowChecked('photos', allOn), true);

  const photosOnly = { kinds: ['photo' as ItemKind], groups: [] as MapGroup[], activities: [], pinKinds: [] as string[], query: '' };
  assert.equal(communityMapLegendRowChecked('photos', photosOnly), true);
  assert.equal(communityMapLegendRowChecked('route-group:bike', photosOnly), false);

  const routesFootOnly = {
    kinds: ['route' as ItemKind],
    groups: ['foot' as MapGroup],
    activities: [],
    pinKinds: [] as string[],
    query: '',
  };
  assert.equal(communityMapLegendRowChecked('route-group:foot', routesFootOnly), true);
  assert.equal(communityMapLegendRowChecked('route-group:bike', routesFootOnly), false);
});

test('buildCommunityMapLegendRows and the chips reflect filter state on checked', () => {
  const filters = {
    kinds: ['route' as ItemKind, 'pin' as ItemKind],
    groups: ['bike' as MapGroup],
    activities: [],
    pinKinds: ['Camp'],
    query: '',
  };
  const rows = buildCommunityMapLegendRows(SAMPLE_OBJECTS, filters);
  assert.equal(rows.find((r) => r.id === 'route-group:bike')?.checked, true);
  assert.equal(rows.find((r) => r.id === 'route-group:foot')?.checked, false);
  assert.equal(rows.find((r) => r.id === 'photos')?.checked, false);
  const chips = communityPinChips(SAMPLE_OBJECTS, filters);
  assert.equal(chips.find((c) => c.id === 'pin:Camp')?.checked, true);
  assert.equal(chips.find((c) => c.id === 'pin:Parking')?.checked, false);
});

test('every old legend id is covered by a current control', () => {
  const old = communityLegacyLegendIds();
  // The old list: Photos, Routes, a row per route group, Pins and a row per pin kind.
  assert.deepEqual(old.slice(0, 6), ['photos', 'routes', 'route-group:foot', 'route-group:run', 'route-group:bike', 'route-group:snow']);
  assert.equal(old.length, 6 + 1 + PIN_KINDS.length);

  for (const id of old) {
    const covered = communityControlForLegacyId(id, EVERYTHING);
    assert.ok(covered, `${id} has no control`);
    if (id === 'photos' || id.startsWith('route-group:')) {
      assert.equal(covered.control, 'legend-row', id);
      assert.deepEqual(covered.ids, [id]);
    } else if (id === 'routes') {
      assert.equal(covered.control, 'legend-row', id);
      assert.deepEqual(covered.ids, ['route-group:bike', 'route-group:foot', 'route-group:run', 'route-group:snow']);
    } else if (id === 'pins') {
      assert.equal(covered.control, 'pin-chips', id);
      assert.equal(covered.ids.length, PIN_KINDS.length);
    } else {
      assert.equal(covered.control, 'pin-chips', id);
      assert.deepEqual(covered.ids, [id]);
    }
  }
});

test('with one route group the old route ids land on the single Routes row', () => {
  const objects = SAMPLE_OBJECTS.filter((o) => o.id !== 'r2');
  assert.deepEqual(communityControlForLegacyId('route-group:foot', objects)?.ids, ['routes']);
  assert.deepEqual(communityControlForLegacyId('routes', objects)?.ids, ['routes']);
  assert.equal(communityControlForLegacyId('route-group:snow', [obj({ id: 'p', type: 'photo' })]), null);
});

test('communityCheckedIds saves rows and chips under the ids the old legend used', () => {
  assert.deepEqual(communityCheckedIds(SAMPLE_OBJECTS, emptyFilters), [
    'photos',
    'route-group:bike',
    'route-group:foot',
    'pins',
    'pin:Camp',
    'pin:Parking',
  ]);
  const onlyCamp = { kinds: ['pin' as ItemKind], groups: [], activities: [], pinKinds: ['Camp'], query: '' };
  assert.deepEqual(communityCheckedIds(SAMPLE_OBJECTS, onlyCamp), ['pins', 'pin:Camp']);
});

const KEY = mapLegendStorageKey(COMMUNITY_MAP_LEGEND_ID);

function pinItem(category: string): MapItem {
  return { kind: 'pin', category } as MapItem;
}

test('saved state from the old legend loads: pin kinds come back as chip filters', () => {
  const store = memoryStorage({ [KEY]: JSON.stringify(['photos', 'route-group:bike', 'route-group:foot', 'pin:Camp']) });
  const filters = resolveCommunityLegendFilters(SAMPLE_OBJECTS, store);
  assert.ok(filters);
  assert.deepEqual([...filters.kinds].sort(), ['photo', 'pin', 'route']);
  assert.deepEqual(filters.pinKinds, ['Camp']);
  assert.equal(passesPills(pinItem('Camp'), filters), true);
  assert.equal(passesPills(pinItem('Parking'), filters), false);
});

test('saved state with only pin kinds keeps pins and hides photos and routes', () => {
  const store = memoryStorage({ [KEY]: JSON.stringify(['pin:Parking']) });
  const filters = resolveCommunityLegendFilters(SAMPLE_OBJECTS, store);
  assert.deepEqual(filters?.kinds, ['pin']);
  assert.deepEqual(filters?.pinKinds, ['Parking']);
});

test('saved state with a route group and no pins hides pins', () => {
  const store = memoryStorage({ [KEY]: JSON.stringify(['photos', 'route-group:foot']) });
  const filters = resolveCommunityLegendFilters(SAMPLE_OBJECTS, store);
  assert.deepEqual([...(filters?.kinds ?? [])].sort(), ['photo', 'route']);
  assert.deepEqual(filters?.groups, ['foot']);
  assert.deepEqual(filters?.pinKinds, []);
});

test('everything saved on, or nothing saved, leaves the map unfiltered', () => {
  assert.equal(resolveCommunityLegendFilters(SAMPLE_OBJECTS, memoryStorage()), null);
  const all = memoryStorage({ [KEY]: JSON.stringify(communityCheckedIds(SAMPLE_OBJECTS, emptyFilters)) });
  assert.equal(resolveCommunityLegendFilters(SAMPLE_OBJECTS, all), null);
});

test('old Routes and Pins ids widen to the rows and chips there are now', () => {
  const store = memoryStorage({ [KEY]: JSON.stringify(['routes', 'pins']) });
  const filters = resolveCommunityLegendFilters(SAMPLE_OBJECTS, store);
  assert.deepEqual([...(filters?.kinds ?? [])].sort(), ['pin', 'route']);
  assert.deepEqual(filters?.groups, ['foot', 'bike']);
  assert.deepEqual([...(filters?.pinKinds ?? [])].sort(), ['Camp', 'Parking']);
});

test('runs get their own purple Runs legend row, separate from On foot', () => {
  const objects: MapObject[] = [
    ...SAMPLE_OBJECTS,
    obj({ id: 'r3', type: 'route', status: 'run' }),
  ];
  const rows = defaultCommunityMapLegendRows(objects);
  const runs = rows.find((r) => r.id === 'route-group:run');
  assert.ok(runs, 'Runs row is missing');
  assert.equal(runs.label, 'Runs');
  assert.equal(runs.count, 1);
  assert.equal(runs.swatch.kind, 'line');
  if (runs.swatch.kind === 'line') assert.equal(runs.swatch.color, '#8e44ad');
  const foot = rows.find((r) => r.id === 'route-group:foot');
  assert.equal(foot?.count, 1);

  const runsOff = {
    kinds: ['route' as ItemKind],
    groups: ['foot' as MapGroup, 'bike' as MapGroup],
    activities: [],
    pinKinds: [] as string[],
    query: '',
  };
  assert.equal(communityMapLegendRowChecked('route-group:run', runsOff), false);
  assert.equal(communityMapLegendRowChecked('route-group:foot', runsOff), true);
  const runItem: MapItem = {
    id: 'r3', kind: 'route', title: 'North Elba', who: 'tom', date: null, activity: 'run',
    category: '', color: '#8e44ad', trackId: 'r3', href: '/routes/r3', lng: 0, lat: 0,
  } as unknown as MapItem;
  assert.equal(passesPills(runItem, runsOff), false);
  assert.equal(passesPills(runItem, { ...runsOff, groups: ['run' as MapGroup] }), true);
});
