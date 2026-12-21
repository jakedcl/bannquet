import assert from 'node:assert/strict';
import test from 'node:test';
import {
  avalancheProductIsExpired,
  avalancheProductSourceStatus,
} from '@/lib/mountain-weather/avalanche-display';
import type { AvalancheMapLayerFeature, AvalancheProductBundle } from '@/lib/mountain-weather/avalanche-types';

const MAP: AvalancheMapLayerFeature = {
  productId: 2355,
  zoneName: 'Presidential Range',
  centerId: 'MWAC',
  centerName: 'MWAC',
  offSeason: false,
  travelAdvice: null,
  dangerLabel: 'no rating',
  dangerLevel: -1,
  link: null,
  startDate: null,
  endDate: null,
  state: 'NH',
};

function bundle(overrides: Partial<AvalancheProductBundle>): AvalancheProductBundle {
  return {
    centerId: 'MWAC',
    productId: 2355,
    bulletinId: 1,
    zoneName: 'Presidential Range',
    productType: 'summary',
    author: 'test',
    offSeason: false,
    publishedTime: '2026-12-17T13:12:00+00:00',
    expiresTime: '2026-12-25T10:00:00+00:00',
    lastKnownIssued: '2026-12-17T13:12:00+00:00',
    bottomLine: '<p>Active bulletin.</p>',
    hazardDiscussion: null,
    discussion: null,
    travelAdvice: null,
    dangerLabel: 'no rating',
    dangerLevel: -1,
    dangerBands: [],
    problems: [],
    weatherData: null,
    observations: null,
    extraTopLevel: [],
    forecastZone: null,
    link: null,
    mapLayer: MAP,
    ...overrides,
  };
}

test('multi-day summary stays ok while expires_time is in the future', () => {
  const now = Date.parse('2026-12-20T18:00:00+00:00');
  const b = bundle({});
  assert.equal(avalancheProductIsExpired(b, now), false);
  assert.equal(avalancheProductSourceStatus(b, 12, now), 'ok');
});

test('product is stale after expires_time passes', () => {
  const now = Date.parse('2026-12-26T00:00:00+00:00');
  const b = bundle({});
  assert.equal(avalancheProductIsExpired(b, now), true);
  assert.equal(avalancheProductSourceStatus(b, 12, now), 'stale');
});