import assert from 'node:assert/strict';
import test from 'node:test';
import { auditWebcamPlaces } from '@/lib/mountain-weather/webcam-place-audit';
import { explicitWebcamsForPlace } from '@/lib/mountain-weather/place-webcams';
import { milesBetween } from '@/lib/mountain-weather/geo-miles';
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

test('sugarbush stakes and Bretton Woods cam show on their explicit places', () => {
  const all = webcamsFromFiles();
  assert.ok(explicitWebcamsForPlace('mount-ellen', all).some((w) => w.id === 'sugarbush-summit-stake'));
  assert.ok(explicitWebcamsForPlace('mount-washington', all).some((w) => w.id === 'mwo-bretton-woods'));
  assert.ok(explicitWebcamsForPlace('baldface-mountain', all).some((w) => w.id === 'mwo-cranmore-meister'));
});

test('same-site cameras list the station they sit on', () => {
  const byId = new Map(webcamsFromFiles().map((cam) => [cam.id, cam]));
  assert.deepEqual(byId.get('nysm-essx-cam')?.stationIds, ['ESSX']);
  assert.deepEqual(byId.get('mwo-observation-deck')?.stationIds, ['SUMT', 'KMWN']);
  assert.deepEqual(byId.get('mwo-observatory-tower')?.stationIds, ['SUMT', 'KMWN']);
  assert.deepEqual(byId.get('mwo-west-view')?.stationIds, ['SUMT', 'KMWN']);
  assert.deepEqual(byId.get('mwo-north-view')?.stationIds, ['SUMT', 'KMWN']);
  assert.deepEqual(byId.get('ne511-vt-buels-gore-17')?.stationIds, ['VT028']);
  assert.deepEqual(byId.get('ne511-me-4-sandy-river')?.stationIds, ['NEC-1228']);
  assert.deepEqual(byId.get('ne-webcam-nps-mcfarland-hill')?.stationIds, ['ANPM1']);
  assert.deepEqual(byId.get('ne-webcam-cannon-mountain-view')?.stationIds, ['CANN']);
});

test('metro CAMNET cameras are eligible for nearby saltwater bases', () => {
  const all = webcamsFromFiles();
  const radiusMi = 25 / 1.609344;
  const cases = [
    { id: 'Boston', lat: 42.35388888888889, lng: -71.05027777777778, prefix: 'ne-webcam-camnet-bluehill-' },
    { id: 'Kings Point', lat: 40.810298919677734, lng: -73.76490020751953, prefix: 'ne-webcam-camnet-nyc-' },
    { id: 'The Battery', lat: 40.70055389404297, lng: -74.01416778564453, prefix: 'ne-webcam-camnet-nyc-' },
    { id: 'Atlantic City', lat: 39.356666564941406, lng: -74.41805267333984, prefix: 'ne-webcam-camnet-brigantine-' },
  ];
  for (const place of cases) {
    const nearest = all
      .filter((cam) => cam.dynamic !== false && cam.lat != null && cam.lon != null)
      .map((cam) => ({ id: cam.id, mi: milesBetween(place.lat, place.lng, cam.lat!, cam.lon!) }))
      .filter((row) => row.mi <= radiusMi)
      .sort((a, b) => a.mi - b.mi || a.id.localeCompare(b.id))[0];
    assert.ok(nearest, place.id);
    assert.ok(nearest.id.startsWith(place.prefix), `${place.id} got ${nearest.id}`);
  }
});
