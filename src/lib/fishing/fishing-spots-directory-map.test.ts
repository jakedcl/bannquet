import assert from 'node:assert/strict';
import test from 'node:test';
import { freshwaterMapPins } from './fishing-spots-directory-map';

const base = {
  id: 'x',
  name: 'Test',
  stateLabel: 'NY',
  stateCode: 'ny' as const,
  kind: 'River' as const,
  status: null,
  href: '/fishing/01362500',
  external: false,
  usgsHref: null,
  search: 'test',
  site: null,
  flow: null,
  flowSort: null,
  flowState: null,
  temp: null,
  tempState: null,
  verdict: null,
  county: null,
  town: null,
  species: null,
  acres: null,
  note: null,
  launch: null,
  when: null,
  number: null,
  numberSort: null,
  stockingInfo: null,
  regsText: null,
  description: null,
  accessType: null,
  photoHref: null,
  sourceName: null,
  sourceHref: null,
  linkOnly: false,
};

test('freshwaterMapPins skips rows without coordinates', () => {
  assert.equal(freshwaterMapPins([{ ...base, lat: null, lon: null }]).length, 0);
  assert.equal(freshwaterMapPins([{ ...base, lat: 42, lon: -74 }]).length, 1);
});