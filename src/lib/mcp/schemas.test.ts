import assert from 'node:assert/strict';
import test from 'node:test';
import {
  findNearbySchema,
  fishingSpotsSchema,
  mountainConditionsSchema,
  riverGaugeSchema,
  searchPlacesSchema,
  snowReportsSchema,
  webcamsNearSchema,
} from '@/lib/mcp/schemas';

test('search_places rejects an empty query and a limit that is too big', () => {
  assert.equal(searchPlacesSchema.safeParse({ query: '' }).success, false);
  assert.equal(searchPlacesSchema.safeParse({ query: 'marcy', limit: 11 }).success, false);
  assert.equal(searchPlacesSchema.safeParse({ query: 'marcy' }).success, true);
});

test('find_nearby rejects latitude out of range', () => {
  assert.equal(findNearbySchema.safeParse({ lat: 91, lng: -73 }).success, false);
  assert.equal(findNearbySchema.safeParse({ lat: 44.1, lng: -73.9 }).success, true);
});

test('mountain conditions requires a place', () => {
  assert.equal(mountainConditionsSchema.safeParse({}).success, false);
  assert.equal(mountainConditionsSchema.safeParse({ place: 'mount-marcy' }).success, true);
});

test('river gauge and fishing spots require an identifier', () => {
  assert.equal(riverGaugeSchema.safeParse({}).success, false);
  assert.equal(riverGaugeSchema.safeParse({ site: '04273500' }).success, true);
  assert.equal(fishingSpotsSchema.safeParse({ water: 'both' }).success, false);
  assert.equal(fishingSpotsSchema.safeParse({ query: 'placid' }).success, true);
});

test('webcams and snow reports require a place or a point', () => {
  assert.equal(webcamsNearSchema.safeParse({}).success, false);
  assert.equal(webcamsNearSchema.safeParse({ place: 'mount-washington' }).success, true);
  assert.equal(snowReportsSchema.safeParse({}).success, false);
  assert.equal(snowReportsSchema.safeParse({ lat: 44.27, lng: -71.3 }).success, true);
});
