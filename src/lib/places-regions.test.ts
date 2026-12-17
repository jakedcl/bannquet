import assert from 'node:assert/strict';
import test from 'node:test';
import {
  canonicalPlaceRegionFilter,
  freshwaterPlaceRegion,
  normalizeMountainPlaceRegion,
  saltwaterCoastRegion,
  stateCodeForFishingRegion,
} from './places-regions';

test('fishing state names map to state codes, not region titles', () => {
  assert.equal(stateCodeForFishingRegion('Connecticut'), 'ct');
  assert.deepEqual(freshwaterPlaceRegion('Connecticut'), { sectionId: '', sectionTitle: '' });
  assert.deepEqual(freshwaterPlaceRegion('Catskills'), { sectionId: 'catskills', sectionTitle: 'Catskills' });
});

test('mountain sections collapse to shared region labels', () => {
  assert.deepEqual(normalizeMountainPlaceRegion('catskill-mountains', 'Catskill Mountains'), {
    sectionId: 'catskills',
    sectionTitle: 'Catskills',
  });
  assert.deepEqual(normalizeMountainPlaceRegion('northern-greens', 'Northern Greens'), {
    sectionId: 'greens',
    sectionTitle: 'Greens',
  });
  assert.deepEqual(normalizeMountainPlaceRegion('presidential-range', 'Presidential Range'), {
    sectionId: 'whites',
    sectionTitle: 'Whites',
  });
});

test('saltwater uses coastal regions, not access types', () => {
  assert.deepEqual(saltwaterCoastRegion('great-kills'), {
    sectionId: 'staten-island-ny-harbor',
    sectionTitle: 'Staten Island / NY Harbor',
  });
  assert.deepEqual(saltwaterCoastRegion('boston'), {
    sectionId: 'boston-harbor',
    sectionTitle: 'Boston Harbor',
  });
});

test('region URL params accept legacy mountain section ids', () => {
  assert.equal(canonicalPlaceRegionFilter('adirondack-high-peaks'), 'adirondacks');
  assert.equal(canonicalPlaceRegionFilter('adirondacks'), 'adirondacks');
  assert.equal(canonicalPlaceRegionFilter('mahoosucs-bigelow'), 'western-maine');
  assert.equal(canonicalPlaceRegionFilter('western-maine'), 'western-maine');
  assert.equal(canonicalPlaceRegionFilter('shore-access'), null);
});