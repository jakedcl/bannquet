import assert from 'node:assert/strict';
import test from 'node:test';
import { auditWebcamPlaces } from '@/lib/mountain-weather/webcam-place-audit';
import { webcamsForPlace } from '@/lib/mountain-weather/webcams.server';
import { webcamsFromFiles } from '@/lib/mountain-weather/webcams-from-files';

test('every catalog webcam is linked or intentionally standalone', async () => {
  const all = webcamsFromFiles();
  const byId = new Map(all.map((w) => [w.id, w]));
  const rows = await auditWebcamPlaces(all);
  for (const row of rows) {
    const cam = byId.get(row.id)!;
    const pinned = row.linkedPlaceIds.length > 0 || cam.stationIds.length > 0;
    assert.ok(pinned || cam.catalogOnly, `${row.id} should be linked: ${row.unlinkedReason}`);
  }
});

test('sugarbush stakes and Bretton Woods cam show on their explicit places', async () => {
  assert.ok((await webcamsForPlace('mount-ellen')).some((w) => w.id === 'sugarbush-summit-stake'));
  assert.ok((await webcamsForPlace('mount-washington')).some((w) => w.id === 'mwo-bretton-woods'));
  assert.ok((await webcamsForPlace('baldface-mountain')).some((w) => w.id === 'mwo-cranmore-meister'));
});