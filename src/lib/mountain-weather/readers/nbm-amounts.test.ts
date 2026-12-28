import assert from 'node:assert/strict';
import test from 'node:test';
import { nbmByteRange, nbmRunCandidates } from '@/lib/mountain-weather/readers/nbm-amounts';

test('runs are the 00, 06, 12 and 18 UTC ones that have had time to finish', () => {
  const runs = (now: string) => nbmRunCandidates(Date.parse(now), 2).map((ms) => new Date(ms).toISOString().slice(0, 13));
  assert.deepEqual(runs('2026-12-27T18:30:00Z'), ['2026-12-27T12', '2026-12-27T06']);
  assert.deepEqual(runs('2026-12-28T01:20:00Z'), ['2026-12-28T00', '2026-12-27T18']);
});

test('the byte range is the 6-hour amount, not the 1-hour one or a probability', () => {
  const idx = [
    '32:100:d=2026122712:APCP:surface:114-120 hour acc fcst:prob >0.254:prob fcst 255/255',
    '52:200:d=2026122712:APCP:surface:119-120 hour acc fcst:',
    '53:300:d=2026122712:APCP:surface:114-120 hour acc fcst:',
    '58:450:d=2026122712:ASNOW:surface:114-120 hour acc fcst:',
  ].join('\n');
  assert.equal(nbmByteRange(idx, 'APCP', 120), 'bytes=300-449');
  assert.equal(nbmByteRange(idx, 'ASNOW', 120), 'bytes=450-');
  assert.equal(nbmByteRange(idx, 'APCP', 126), null);
});
