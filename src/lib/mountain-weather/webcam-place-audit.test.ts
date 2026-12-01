import assert from 'node:assert/strict';
import test from 'node:test';
import { auditWebcamPlaces } from '@/lib/mountain-weather/webcam-place-audit';
import { webcamsForPlace } from '@/lib/mountain-weather/webcams';

test('every catalog webcam is linked on at least one place except the two statewide hubs', () => {
  const allowUnlinked = new Set(['nys-mesonet-camera-viewer', 'new-england-511-cameras']);
  const rows = auditWebcamPlaces();
  for (const row of rows) {
    if (allowUnlinked.has(row.id)) {
      assert.equal(row.linkedPlaceIds.length, 0);
      assert.ok(row.unlinkedReason);
      continue;
    }
    assert.ok(row.linkedPlaceIds.length > 0, `${row.id} should be linked: ${row.unlinkedReason}`);
  }
});

test('sugarbush stakes and Bretton Woods cam show on their explicit places', () => {
  assert.ok(webcamsForPlace('mount-ellen').some((w) => w.id === 'sugarbush-summit-stake'));
  assert.ok(webcamsForPlace('mount-washington').some((w) => w.id === 'mwo-bretton-woods'));
  assert.ok(webcamsForPlace('baldface-mountain').some((w) => w.id === 'mwo-cranmore-meister'));
});