import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const panel = readFileSync(new URL('./SnowAvalanchePlacePanel.tsx', import.meta.url), 'utf8');

test('avalanche place panel avoids duplicate general lines and receipt time', () => {
  assert.doesNotMatch(panel, /General avalanche information \(no danger rating\)/);
  assert.doesNotMatch(panel, /subtitle="Forecaster discussion"/);
  assert.match(panel, /linkLabel="Center forecast page"/);
  assert.doesNotMatch(panel, /Original ›/);
  assert.doesNotMatch(panel, /\bextra=/);
});