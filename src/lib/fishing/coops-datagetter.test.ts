
import assert from 'node:assert/strict';
import test from 'node:test';
import { coopsWindText } from '@/lib/fishing/coops-datagetter';

test('CO-OPS wind arrives in knots and is shown in mph', () => {
  assert.equal(coopsWindText({ s: '16.72', g: '21.38', dr: 'SSE' }), 'SSE 19 mph, gust 25');
  assert.equal(coopsWindText({ s: '0', g: '0', dr: 'N' }), 'N 0 mph');
  assert.equal(coopsWindText({ s: '' }), null);
});
