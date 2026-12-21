import assert from 'node:assert/strict';
import test from 'node:test';
import type { MeasuredStation } from '@/lib/mountain-weather/measured-conditions';
import type { PlaceStationLink } from '@/lib/mountain-weather/place-stations';
import {
  observerPlaceCardHeadline,
  observerPlaceCardReadings,
  stationCardDistanceTag,
  stationCardHero,
  stationCardInlineMeta,
} from '@/lib/mountain-weather/station-smart-card';

function baseReading(overrides: Partial<MeasuredStation>): MeasuredStation {
  return {
    source: 'COCORAHS',
    stationId: 'NH-NH-44',
    name: 'CARROLL 4.6 NE, NH',
    tag: 'Summit',
    state: 'NH',
    elevationFt: 1200,
    observedAt: '2026-12-21T12:00:00Z',
    ageMinutes: 180,
    stale: false,
    temperature: null,
    windChill: null,
    windSpeed: null,
    windGust: null,
    ...overrides,
  };
}

function summitLink(overrides: Partial<PlaceStationLink> = {}): PlaceStationLink {
  return {
    atPlace: true,
    distanceMi: 0,
    stationLowerByFt: 0,
    stationElevationFt: 5000,
    approximate: false,
    station: {
      id: 'test',
      name: 'Summit Sta',
      source: 'NWS',
      state: 'NH',
      tag: 'Summit',
    } as PlaceStationLink['station'],
    ...overrides,
  };
}

test('CoCoRaHS snow-depth-only station promotes snow on the ground, not dashes', () => {
  const hero = stationCardHero(
    baseReading({
      snowDepthIn: 11,
    }),
  );
  assert.equal(hero.kind, 'readings');
  if (hero.kind !== 'readings') return;
  assert.equal(hero.primary.label, 'Snow on the ground');
  assert.equal(hero.primary.value, '11 in');
});

test('weather station keeps temp and wind in the hero with snow in extras', () => {
  const hero = stationCardHero(
    baseReading({
      source: 'NWS',
      temperature: 28,
      windSpeed: 12,
      windGust: 22,
      snowDepthIn: 11,
    }),
  );
  assert.equal(hero.kind, 'weather');
  if (hero.kind !== 'weather') return;
  assert.equal(hero.temp, 28);
  assert.equal(hero.wind, 12);
  assert.equal(hero.gust, 22);
  assert.ok(hero.extras.some((e) => e.label === 'Snow on the ground' && e.value === '11 in'));
});

test('summit badge hides redundant 0 mi distance and uses inline meta', () => {
  const onSummit = summitLink();
  assert.equal(stationCardDistanceTag(onSummit, 'On summit'), null);
  assert.deepEqual(stationCardInlineMeta(onSummit, 'On summit', 'NWS'), ['On summit', 'NWS']);
  assert.equal(stationCardDistanceTag(summitLink({ stationLowerByFt: 180 }), 'On summit'), '-180 ft');
});

test('observer Now tab rows headline snow and list structured metrics', () => {
  const reading = baseReading({
    source: 'OBSERVER',
    observer: true,
    snowDepthIn: 9,
    columns: { snowfallDay: 4, precipDay: 0.33 },
  });
  assert.equal(observerPlaceCardHeadline(reading), '9 in snow depth · 4.0 in new snow');
  const metrics = observerPlaceCardReadings(reading);
  assert.ok(metrics.some((m) => m.label === 'Snow depth' && m.value === '9 in'));
  assert.ok(metrics.some((m) => m.label === 'New snow' && m.value === '4.0 in'));
  assert.ok(metrics.some((m) => m.label === 'Precip' && m.value === '0.33 in'));
});