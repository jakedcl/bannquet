import assert from 'node:assert/strict';
import test from 'node:test';
import {
  additionalSnowMetrics,
  buildUnifiedPlaceStations,
  observerHasRecentReport,
  stationPlaceFit,
  unifiedStationIcon,
  type UnifiedPlaceStation,
} from '@/lib/mountain-weather/place-unified-stations';
import { COOP_NOHRSC_COOP_IDS, mergedCoopStationId } from './coop-nohrsc-merge';
import type { PlaceStationLink } from '@/lib/mountain-weather/place-stations';
import type { PlaceLiveData } from '@/lib/mountain-weather/read-place-live';
import type { SnowGroundReading } from '@/lib/mountain-weather/snow-types';

function link(id: string, distanceMi: number): PlaceStationLink {
  return {
    station: { id, name: id, source: 'NWS', state: 'NH', tag: 'Weather station', elevationFt: 4000 },
    distanceMi,
    stationElevationFt: 4000,
    atPlace: false,
    stationLowerByFt: null,
    approximate: false,
  };
}

function liveData(overrides: Partial<PlaceLiveData['stations']> = {}, readings: PlaceLiveData['readings'] = {}): PlaceLiveData {
  return {
    readings,
    unavailable: [],
    webcams: [],
    stations: {
      atPlace: [],
      closestInElevation: null,
      nearest: link('near', 1),
      observers: [],
      snowDepthNear: [],
      others: [],
      fallback: null,
      ...overrides,
    },
  };
}

function snowRow(stationId: string, fields: SnowGroundReading['fields']): SnowGroundReading {
  return {
    stationId,
    name: stationId,
    operator: 'NOHRSC',
    relay: null,
    kind: 'measured',
    distanceMi: 2,
    elevationFt: 2000,
    elevationDiffFt: -500,
    observedAt: '2026-01-01T12:00:00Z',
    observedAtEt: null,
    ageMinutes: 30,
    stale: false,
    fields,
    href: `/weather/stations/${stationId}`,
    sourceHref: null,
    dedupeKey: stationId,
  };
}

test('buildUnifiedPlaceStations merges snow into existing live station', () => {
  const data = liveData({ nearest: link('pinkham', 0.5) }, {});
  const snow = [snowRow('pinkham', [{ label: 'Snow depth', value: '12 in', element: 'snowdepth' }])];
  const preview = buildUnifiedPlaceStations(data, snow);
  assert.equal(preview.length, 1);
  assert.equal(preview[0]!.stationId, 'pinkham');
  assert.equal(preview[0]!.snow?.fields[0]?.value, '12 in');
});

test('quiet observers sort after reporting stations', () => {
  const data = liveData(
    {
      nearest: link('active', 1),
      observers: [link('quiet-obs', 0.3)],
    },
    { active: { observedAt: '2026-12-30T19:10:00Z', ageMinutes: 8, stale: false, temperature: 20 } as PlaceLiveData['readings'][string] },
  );
  const preview = buildUnifiedPlaceStations(data, null);
  const ranks = preview.map((r) => r.stationId);
  const activeIdx = ranks.indexOf('active');
  const quietIdx = ranks.indexOf('quiet-obs');
  assert.ok(activeIdx >= 0 && quietIdx >= 0);
  assert.ok(activeIdx < quietIdx);
});

test('unifiedStationIcon picks snow for snow-only rows', () => {
  const row: UnifiedPlaceStation = {
    stationId: 'cocorahs-1',
    link: null,
    snow: snowRow('cocorahs-1', [{ label: 'Snow depth', value: '5 in', element: 'snowdepth' }]),
    reading: undefined,
    isObserver: false,
  };
  assert.equal(unifiedStationIcon(row), 'snow');
});

test('observerHasRecentReport is false without readings', () => {
  assert.equal(observerHasRecentReport(undefined), false);
});

test('every confirmed NOAA snow alias groups under its observer ID with one station location', () => {
  const depth: SnowGroundReading['fields'] = [{ label: 'Snow depth', value: '10 in', element: 'snowdepth' }];
  for (const id of COOP_NOHRSC_COOP_IDS) {
    const observerId = mergedCoopStationId(id);
    const observer = link(observerId, 9.6);
    const mesonet = link('LKPL', 9.4);
    const data = liveData({ nearest: mesonet, observers: [observer], snowDepthNear: [link(id, 13.6)] });
    const preview = buildUnifiedPlaceStations(data, [snowRow(id, depth)]);
    assert.deepEqual(new Set(preview.map((row) => row.stationId)), new Set(['LKPL', observerId]));
    const row = preview.find((row) => row.stationId === observerId);
    assert.equal(row?.link, observer);
    assert.equal(row?.isObserver, true);
    assert.deepEqual(row?.snow?.fields, depth);

    const onlySnow = buildUnifiedPlaceStations(liveData({ nearest: null }), [snowRow(id, depth)]);
    assert.equal(onlySnow[0]?.stationId, observerId);
    assert.equal(onlySnow[0]?.isObserver, true);
    assert.deepEqual(onlySnow[0]?.snow?.fields, depth);
  }
});

test('snow depth appears once while snowfall for different periods remains visible', () => {
  const snow = snowRow('LKPL', [
    { label: 'Snow depth', value: '5 in', element: 'snowdepth' },
    { label: 'New snow', value: '3 in', element: 'snowfall' },
    { label: 'Season snowfall', value: '30 in', element: 'snowfall' },
  ]);
  const shown = [{ label: 'Snow on the ground' }, { label: 'New snow' }];
  assert.deepEqual(additionalSnowMetrics(snow, shown, true), [{ label: 'Season snowfall', value: '30 in' }]);
  assert.deepEqual(additionalSnowMetrics(snow, shown, false).map((m) => m.label), ['Snow depth', 'Season snowfall']);
});

test('a slightly late nearby station comes before a fresh far one', () => {
  const late = { observedAt: '2026-01-01T12:00:00Z', ageMinutes: 23, stale: true, temperature: 26 } as PlaceLiveData['readings'][string];
  const data = liveData({ nearest: link('LKPL', 10.4) }, { LKPL: late });
  const rows = buildUnifiedPlaceStations(data, [{ ...snowRow('far', [{ label: 'Snow depth', value: '0 in', element: 'snowdepth' }]), distanceMi: 26.7 }]);
  assert.deepEqual(rows.map((r) => r.stationId), ['LKPL', 'far']);
});

function weatherLink(id: string, distanceMi: number, stationLowerByFt: number, atPlace = false): PlaceStationLink {
  return {
    station: { id, name: id, source: 'MWO', state: 'NH', tag: 'Mountainside', elevationFt: 4000 },
    distanceMi,
    stationElevationFt: 4000,
    atPlace,
    stationLowerByFt,
    approximate: false,
  };
}

function weatherReading(temp: number, extra: Partial<PlaceLiveData['readings'][string]> = {}): PlaceLiveData['readings'][string] {
  return {
    observedAt: '2026-12-30T19:10:00Z',
    ageMinutes: 8,
    stale: false,
    temperature: temp,
    windSpeed: 20,
    windGust: 30,
    ...extra,
  } as PlaceLiveData['readings'][string];
}

test('reporting nearby stations become cards and rank by fit to the place', () => {
  const summit = weatherLink('SUMT', 0, 0, true);
  const roadside = weatherLink('AR53', 1.1, 986);
  const valley = weatherLink('GORHAM', 9.8, 5196);
  const observer = weatherLink('PINKHAM', 2.7, 3834);
  observer.station = { ...observer.station, source: 'OBSERVER', tag: 'Weather station' };
  const data = liveData(
    { atPlace: [summit], others: [valley, roadside], observers: [observer] },
    {
      SUMT: weatherReading(5),
      AR53: weatherReading(8),
      GORHAM: weatherReading(22),
      PINKHAM: weatherReading(18, { observer: true, snowDepthIn: 8 }),
    },
  );
  const rows = buildUnifiedPlaceStations(data, null);
  assert.deepEqual(rows.map((row) => row.stationId), ['SUMT', 'AR53', 'PINKHAM', 'GORHAM']);
  assert.ok(stationPlaceFit(rows[1]!) < stationPlaceFit(rows[2]!));
  assert.ok(stationPlaceFit(rows[2]!) < stationPlaceFit(rows[3]!));
});
