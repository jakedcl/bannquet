import assert from 'node:assert/strict';
import test from 'node:test';
import {
  gisSpotUsesSaltwaterClassificationGate,
  isIdInClassifiedSaltwaterSet,
} from '@/lib/fishing/saltwater-spot-gate';

test('gisSpotUsesSaltwaterClassificationGate covers GIS prefixes and shore hubs', () => {
  assert.equal(gisSpotUsesSaltwaterClassificationGate('mef-boat_launch-1'), true);
  assert.equal(gisSpotUsesSaltwaterClassificationGate('shore-great-kills'), true);
  assert.equal(gisSpotUsesSaltwaterClassificationGate('coops-tide-8447930'), false);
  assert.equal(gisSpotUsesSaltwaterClassificationGate('random'), false);
});

test('isIdInClassifiedSaltwaterSet rejects inland ids dropped from classified GIS', () => {
  const classified = new Set(['mef-coastal_access-1', 'shore-great-kills']);
  assert.equal(isIdInClassifiedSaltwaterSet('mef-boat_launch-inland', classified), false);
  assert.equal(isIdInClassifiedSaltwaterSet('mef-coastal_access-1', classified), true);
  assert.equal(isIdInClassifiedSaltwaterSet('coops-tide-1', classified), true);
});