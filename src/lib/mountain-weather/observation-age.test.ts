import assert from 'node:assert/strict';
import test from 'node:test';
import { observationAgeLine, observationAgeSentence } from '@/lib/mountain-weather/observation-age';

test('observationAgeLine marks fresh NRCS as Live', () => {
  const line = observationAgeLine({ ageMinutes: 30, stale: false, source: 'NRCS' });
  assert.equal(line.prefix, 'Live');
  assert.equal(observationAgeSentence(line), 'Live · 30 min ago');
});

test('observationAgeLine marks CoCoRaHS as Recorded', () => {
  const line = observationAgeLine({ ageMinutes: 360, stale: false, source: 'COCORAHS', manual: true });
  assert.equal(line.prefix, 'Recorded');
});

test('observationAgeLine stale flag preserved', () => {
  const line = observationAgeLine({ ageMinutes: 400, stale: true, source: 'NOHRSC' });
  assert.equal(line.stale, true);
  assert.equal(line.prefix, 'Recorded');
});