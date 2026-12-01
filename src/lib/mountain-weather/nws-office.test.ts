import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { mountainWfoOrgLabel } from '@/lib/mountain-weather/nws-office';

describe('mountainWfoOrgLabel', () => {
  it('names the real forecast office with its WFO id', () => {
    assert.equal(mountainWfoOrgLabel('BTV'), 'National Weather Service Burlington (BTV)');
    assert.equal(mountainWfoOrgLabel('GYX'), 'National Weather Service Gray (GYX)');
  });
});