import assert from 'node:assert/strict';
import test from 'node:test';
import stationsJson from '../../../config/mountain-weather/stations.json';
import roadJson from '../../../config/mountain-weather/road-stations.json';
import snowDepthJson from '../../../config/mountain-weather/snow-depth-stations.json';
import webcamsJson from '../../../config/mountain-weather/webcams.json';
import locationsJson from '../../../config/mountain-weather/station-locations.json';
import handLocationsJson from '../../../config/mountain-weather/station-locations-hand.json';
import snowBindingsJson from '../../../config/mountain-weather/snow-measured-bindings.json';
import { buildStationDirectoryFromConfigs } from '@/lib/mountain-weather/station-directory-build';
import { stationForPageParamFromConfigs } from '@/lib/mountain-weather/station-page-route-from-files';
import { stationPagePath, stationPageParamFromPath } from '@/lib/mountain-weather/station-links';
import { nohrscIdsReplacedByScan } from '@/lib/mountain-weather/readers/nrcs-scan';

/** The id a rendered link carries, resolved the way the proxy and the page resolve it. */
function linkResolves(stationId: string): boolean {
  const param = stationPageParamFromPath(stationPagePath(stationId));
  return param !== null && stationForPageParamFromConfigs(param) !== null;
}

function unresolved(ids: Iterable<string>): string[] {
  return [...new Set(ids)].filter((id) => !linkResolves(id)).sort();
}

const keysOf = (record: object) => Object.keys(record).filter((key) => key !== 'note');

test('every station in the directory has a page', () => {
  const ids = buildStationDirectoryFromConfigs().map((entry) => entry.id);
  assert.ok(ids.length > 300, `expected the full directory, got ${ids.length}`);
  assert.deepEqual(unresolved(ids), []);
});

test('every station id in the station config files resolves to a page', () => {
  const config = stationsJson as unknown as Record<string, Record<string, unknown>>;
  const excluded = new Set(Object.keys(config.exclude));
  const ids = [
    ...keysOf(config.extraNws),
    ...keysOf(config.mesonet),
    ...keysOf(config.nysMesonet),
    ...keysOf(config.asrc),
    ...keysOf(config.weatherLink),
    ...keysOf(config.ambient),
    ...keysOf(config.killington),
    ...keysOf(config.observers),
    ...keysOf(roadJson.stations),
    ...keysOf(snowDepthJson.stations),
  ];
  assert.deepEqual(unresolved(ids.filter((id) => !excluded.has(id))), []);
});

test('every station a webcam or a map pin points at has a page', () => {
  const webcamIds = Object.values(webcamsJson.webcams as Record<string, { stationIds?: string[] }>).flatMap((cam) => cam.stationIds ?? []);
  assert.deepEqual(unresolved(webcamIds), [], 'webcams.json stationIds');
  assert.deepEqual(unresolved(keysOf(locationsJson.stations)), [], 'station-locations.json');
  assert.deepEqual(unresolved(keysOf(handLocationsJson.stations)), [], 'station-locations-hand.json');
});

test('every snow-table station the Snow tab can link has a page', () => {
  // The Snow tab drops NOHRSC ids that a SCAN station replaces; every other binding becomes a station link.
  const replaced = nohrscIdsReplacedByScan();
  const ids = [...JSON.stringify(snowBindingsJson.places).matchAll(/"stationId":"([^"]+)"/g)].map((m) => m[1]);
  assert.ok(ids.length > 0);
  assert.deepEqual(unresolved(ids.filter((id) => !replaced.has(id))), []);
});

test('station page paths: only /weather/stations/<id> is checked', () => {
  assert.equal(stationPageParamFromPath('/weather/stations/KMWN'), 'KMWN');
  assert.equal(stationPageParamFromPath('/weather/stations/KMWN/'), 'KMWN');
  assert.equal(stationPageParamFromPath('/weather/stations/COOP-MMNV1'), 'COOP-MMNV1');
  assert.equal(stationPageParamFromPath('/weather/stations'), null);
  assert.equal(stationPageParamFromPath('/weather/stations/'), null);
  assert.equal(stationPageParamFromPath('/weather/stations/KMWN/extra'), null);
  assert.equal(stationPageParamFromPath('/weather/webcams/KMWN'), null);
});

test('unknown, empty and malformed ids are 404s, not errors', () => {
  for (const raw of ['NOPE123', '%20', '%', '%E0%A4%A']) {
    assert.equal(stationForPageParamFromConfigs(raw), null, raw);
  }
});