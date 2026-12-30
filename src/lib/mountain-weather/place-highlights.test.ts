import assert from 'node:assert/strict';
import test from 'node:test';
import { featuredStation, featuredWebcam } from './place-highlights';
import type { PlaceWebcamLive } from './read-place-live';
import type { MountainPlace } from './places';
import type { UnifiedPlaceStation } from './place-unified-stations';
import type { MeasuredStation } from './measured-conditions';

const place: MountainPlace = { id: 'mount-washington', name: 'Mount Washington', lat: 44.27, lng: -71.3, elevationFt: 6288, office: 'GYX', isBase: false };

function camera(name: string, state: 'up' | 'unknown' | 'down', explicit = true): PlaceWebcamLive {
  return {
    webcam: { name, presentation: 'embed-image', stillUrl: '/image.jpg', placeIds: explicit ? [place.id] : [] } as PlaceWebcamLive['webcam'],
    availability: { state, checkedAt: '2026-12-30T12:00:00Z', reason: null },
    media: null,
  };
}

test('prefer a working local summit view, never a down or pictureless camera', () => {
  const summit = camera('Observatory Deck', 'up');
  const road = camera('Road', 'up', false);
  const blank = camera('Summit', 'up');
  blank.webcam.stillUrl = null;
  assert.equal(featuredWebcam(place, [road, camera('Peak', 'unknown'), blank, summit]), summit);
  assert.equal(featuredWebcam(place, [camera('Summit', 'down'), road]), road);
  assert.equal(featuredWebcam(place, [blank]), null);
});

function station(atPlace: boolean, values: Partial<MeasuredStation>): UnifiedPlaceStation {
  return {
    stationId: 'S', isObserver: false, snow: null,
    link: { atPlace, distanceMi: atPlace ? 0 : 4, stationLowerByFt: atPlace ? 0 : 2500, station: { id: 'S', source: 'NWS' } } as UnifiedPlaceStation['link'],
    reading: { observedAt: '2026-12-30T12:00:00Z', ageMinutes: 5, temperature: 0, stale: false, ...values } as MeasuredStation,
  };
}

test('favor a reporting summit, then coverage, and fall back when the summit goes quiet', () => {
  const summit = station(true, {});
  const detailed = station(true, { windSpeed: 30, windGust: 45 });
  const valley = station(false, { windSpeed: 5, windGust: 12 });
  assert.equal(featuredStation([valley, summit])?.row, summit);
  assert.equal(featuredStation([summit, detailed])?.row, detailed);
  assert.equal(featuredStation([station(true, { stale: true }), valley])?.row, valley);
  assert.equal(featuredStation([station(true, { source: 'MWO', ageMinutes: 21 }), valley])?.row, valley);
  assert.equal(featuredStation([station(true, { fromStore: true }), station(true, { observedAt: null })]), null);
});

test('a nearby measured snow report can stand in when instruments stop sending weather', () => {
  const row = station(false, { stale: true });
  row.snow = {
    kind: 'measured', distanceMi: 4, observedAt: '2026-12-30T12:00:00Z', stale: false,
    operator: 'NOHRSC', fields: [{ label: 'Snow depth', value: '8 in', element: 'snowdepth' }],
  } as UnifiedPlaceStation['snow'];
  assert.equal(featuredStation([row])?.view.value, '8 in');
  assert.equal(featuredStation([row])?.view.source, 'NOHRSC');
  assert.equal(featuredStation([row, station(false, {})])?.view.value, '0°F');
  assert.equal(featuredStation([{ ...row, snow: { ...row.snow!, stale: true } }]), null);
});
