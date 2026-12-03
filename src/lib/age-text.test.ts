import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { agoText, minutesSince } from '@/lib/age-text';

describe('agoText', () => {
  it('uses minutes, hours, then days', () => {
    assert.equal(agoText(-2), '0 min');
    assert.equal(agoText(8), '8 min');
    assert.equal(agoText(125), '2 h');
    assert.equal(agoText(3000), '2 d');
  });
  it('reads minutes since an ISO time', () => {
    assert.equal(minutesSince('2026-12-03T12:00:00Z', Date.parse('2026-12-03T12:30:00Z')), 30);
    assert.equal(minutesSince('nope', 0), null);
    assert.equal(minutesSince(null, 0), null);
  });
});
