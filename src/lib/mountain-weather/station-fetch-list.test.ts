import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import test from 'node:test';
import { isDatabaseConfigured } from '@/db';
import { buildStationDirectoryFromConfigs } from '@/lib/mountain-weather/station-directory-build';
import {
  ambientStationConfigs,
  asrcStationConfigs,
  killingtonStationConfigs,
  mesonetStationConfigs,
  nwsStations,
  nysMesonetStationConfigs,
  observerStationConfigs,
  roadStationConfigs,
  weatherLinkStationConfigs,
} from '@/lib/mountain-weather/stations';
import { snowDepthStationConfigs } from '@/lib/mountain-weather/snow-depth-stations';
import {
  stationFetchIds,
  stationFetchListFromEntries,
  type StationFetchList,
} from '@/lib/mountain-weather/station-fetch-list';
import { stationFeedCatalog, stationFetchList } from '@/lib/mountain-weather/station-fetch-list.server';

function byId<T extends { stationId: string }>(rows: T[]): T[] {
  return [...rows].sort((a, b) => a.stationId.localeCompare(b.stationId));
}

function fileFetchList(): StationFetchList {
  return {
    nws: nwsStations(),
    mesonet: mesonetStationConfigs(),
    nysMesonet: nysMesonetStationConfigs(),
    asrc: asrcStationConfigs(),
    weatherLink: weatherLinkStationConfigs(),
    ambient: ambientStationConfigs(),
    killington: killingtonStationConfigs(),
    observers: observerStationConfigs(),
    roads: roadStationConfigs(),
    snowDepth: snowDepthStationConfigs().map((row) => ({
      stationId: row.stationId,
      source: row.source,
      name: row.name,
      state: row.state,
      tag: row.tag,
      elevationFt: row.elevationFt,
      manual: row.manual,
      ...(row.siteUrl ? { siteUrl: row.siteUrl } : {}),
      ...(row.triplet ? { triplet: row.triplet } : {}),
    })),
  };
}

function assertSameFetchList(actual: StationFetchList, expected: StationFetchList) {
  assert.deepEqual(byId(actual.nws), byId(expected.nws));
  assert.deepEqual(byId(actual.mesonet), byId(expected.mesonet));
  assert.deepEqual(byId(actual.nysMesonet), byId(expected.nysMesonet));
  assert.deepEqual(byId(actual.asrc), byId(expected.asrc));
  assert.deepEqual(byId(actual.weatherLink), byId(expected.weatherLink));
  assert.deepEqual(byId(actual.ambient), byId(expected.ambient));
  assert.deepEqual(byId(actual.killington), byId(expected.killington));
  assert.deepEqual(byId(actual.observers), byId(expected.observers));
  assert.deepEqual(byId(actual.roads), byId(expected.roads));
  assert.deepEqual(byId(actual.snowDepth), byId(expected.snowDepth));
  assert.deepEqual(stationFetchIds(actual), stationFetchIds(expected));
}

test('live Stations load reads catalog feeds, not JSON configs', () => {
  const source = readFileSync(resolve(import.meta.dirname, 'measured-conditions.ts'), 'utf8');
  const loader = readFileSync(resolve(import.meta.dirname, 'station-fetch-list.server.ts'), 'utf8');
  assert.match(source, /stationFetchList/);
  assert.equal(source.includes('nwsStations'), false);
  assert.equal(source.includes('roadStationConfigs'), false);
  assert.equal(source.includes('observerStationConfigs'), false);
  assert.equal(source.includes('snowDepthStationConfigs'), false);
  assert.equal(source.includes('stations.json'), false);
  assert.equal(source.includes('road-stations.json'), false);
  assert.equal(source.includes('loadCatalogItems'), false);
  assert.match(loader, /catalogStationFeeds/);
  assert.equal(loader.includes("from '@/lib/catalog/load'"), true);
  assert.equal(/loadCatalogItems\s*\(/.test(loader), false);
  assert.equal(loader.includes('getCatalogBlob'), false);
  assert.equal(loader.includes('stations.json'), false);
});

test('file directory maps to the same fetch list as the JSON readers', () => {
  assertSameFetchList(stationFetchListFromEntries(buildStationDirectoryFromConfigs()), fileFetchList());
});

test('catalog feeds map to the same Stations fetch list as the JSON readers', async (t) => {
  if (!isDatabaseConfigured()) {
    t.skip('DATABASE_URL is required to compare catalog station feeds');
    return;
  }
  const catalog = await stationFetchList();
  const files = fileFetchList();
  assertSameFetchList(catalog, files);
  assert.equal(stationFetchIds(catalog).length, 367);
  const feeds = await stationFeedCatalog();
  assert.equal(feeds.find((row) => row.id === 'KMWN')?.name, 'Mount Washington (NWS station)');
  assert.equal(feeds.find((row) => row.id === 'COOP-LPLN6')?.coop?.id, 'LPLN6');
  assert.equal(feeds.find((row) => row.id === 'VT040')?.road?.nwsId, 'VT040');
  assert.equal(feeds.find((row) => row.id === 'SCAN-2041')?.nrcs?.triplet, '2041:VT:SCAN');
});
