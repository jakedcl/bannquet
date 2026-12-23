import assert from 'node:assert/strict';
import test from 'node:test';
import {
  fmtMtnInClouds,
  fmtMtnLightningRisk,
  mtnLightningShowsRisk,
} from '@/lib/mountain-weather/mtn-display';

test('fmtMtnInClouds maps summit sky phrases', () => {
  assert.equal(fmtMtnInClouds('Obscured'), 'Yes');
  assert.equal(fmtMtnInClouds('In and out of clouds'), 'Partly');
  assert.equal(fmtMtnInClouds('Above'), 'No');
  assert.equal(fmtMtnInClouds('IO'), 'Partly');
  assert.equal(fmtMtnInClouds(null), '—');
  assert.equal(fmtMtnInClouds('95% sky cover'), 'Yes');
  assert.equal(fmtMtnInClouds('10% sky cover'), 'No');
  assert.equal(fmtMtnInClouds('40% sky cover'), 'Partly');
});

test('lightning risk codes hide NR and label LO MD HI', () => {
  assert.equal(mtnLightningShowsRisk('NR'), false);
  assert.equal(mtnLightningShowsRisk(null), false);
  assert.equal(mtnLightningShowsRisk('LO'), true);
  assert.equal(fmtMtnLightningRisk('LO'), 'Low');
  assert.equal(fmtMtnLightningRisk('MD'), 'Moderate');
  assert.equal(fmtMtnLightningRisk('HI'), 'High');
});