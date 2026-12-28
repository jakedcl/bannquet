import assert from 'node:assert/strict';
import test from 'node:test';
import { snowInchesText } from '@/lib/mountain-weather/snow-amount-text';

test('a trace is called a trace, and measured snow keeps its number', () => {
  assert.equal(snowInchesText(0.001), 'Trace');
  assert.equal(snowInchesText(0.0001), 'Trace');
  assert.equal(snowInchesText(0), '0 in');
  assert.equal(snowInchesText(0.1), '0.1 in');
  assert.equal(snowInchesText(2.6), '2.6 in');
});
