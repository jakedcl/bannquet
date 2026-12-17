import assert from 'node:assert/strict';
import test from 'node:test';
import {
  parseFreshwaterCategoryView,
  parseMountainsCategoryView,
  parseSaltwaterCategoryView,
} from './category-view';

test('mountains view params include legacy list', () => {
  assert.equal(parseMountainsCategoryView(undefined), 'peaks');
  assert.equal(parseMountainsCategoryView('list'), 'peaks');
  assert.equal(parseMountainsCategoryView('peaks'), 'peaks');
  assert.equal(parseMountainsCategoryView('stations'), 'stations');
  assert.equal(parseMountainsCategoryView('cameras'), 'cameras');
  assert.equal(parseMountainsCategoryView('map'), 'map');
  assert.equal(parseMountainsCategoryView(['map']), 'map');
  assert.equal(parseMountainsCategoryView('nope'), 'peaks');
});

test('freshwater view params include legacy list', () => {
  assert.equal(parseFreshwaterCategoryView(undefined), 'spots');
  assert.equal(parseFreshwaterCategoryView('list'), 'spots');
  assert.equal(parseFreshwaterCategoryView('spots'), 'spots');
  assert.equal(parseFreshwaterCategoryView('gauges'), 'gauges');
  assert.equal(parseFreshwaterCategoryView('map'), 'map');
});

test('saltwater view params include legacy list', () => {
  assert.equal(parseSaltwaterCategoryView(undefined), 'spots');
  assert.equal(parseSaltwaterCategoryView('list'), 'spots');
  assert.equal(parseSaltwaterCategoryView('tides'), 'tides');
  assert.equal(parseSaltwaterCategoryView('map'), 'map');
});