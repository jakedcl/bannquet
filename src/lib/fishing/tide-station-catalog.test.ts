import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import test from 'node:test';
import { isDatabaseConfigured } from '@/db';
import { CatalogUnavailableError } from '@/lib/catalog/load';
import { COOPS_NE_TIDE_CATALOG } from '@/lib/fishing/coops-tide-catalog';
import { officialTideStationName, placeFromStation, stationFromParam, stationFromParamIn } from '@/lib/fishing/saltwater-place';
import { nearestTideWithin, nearestTideWithinFrom } from '@/lib/fishing/saltwater-tide-link';
import { tideStationRows, tideStationRowsFrom } from '@/lib/mountain-weather/water-stations';
import { tideStationsFromCatalogRows, type TideStationCatalogRow } from '@/lib/fishing/tide-station-catalog';
import { tideStationCatalog } from '@/lib/fishing/tide-station-catalog.server';

function fileRows(): TideStationCatalogRow[] {
  return COOPS_NE_TIDE_CATALOG.map((station) => ({
    sourceId: station.id,
    name: station.name,
    lat: station.lat,
    lng: station.lon,
    state: station.state.toLowerCase(),
    meta: { live: [...station.live], predictionOnly: station.live.length === 0 },
  }));
}

test('runtime tide pages read catalog rows, not the fixture', () => {
  const files = [
    'src/app/fishing/saltwater/station/[id]/page.tsx',
    'src/components/fishing/SaltwaterSpotPage.tsx',
    'src/components/weather/stations/TideStationsPanel.tsx',
    'src/lib/fishing/saltwater-places-load.ts',
    'src/lib/fishing/tide-station-catalog.server.ts',
  ];
  for (const file of files) {
    const source = readFileSync(resolve(file), 'utf8');
    assert.equal(source.includes('coops-ne-tide-catalog.json'), false, file);
    assert.equal(source.includes('COOPS_NE_TIDE_CATALOG'), false, file);
  }
  const loader = readFileSync(resolve('src/lib/fishing/tide-station-catalog.server.ts'), 'utf8');
  assert.match(loader, /tide_station:coops-%/);
  assert.match(loader, /CatalogUnavailableError/);
  assert.equal(loader.includes('loadCatalogItems'), false);
});

test('empty catalog tide rows throw instead of falling back to the fixture', () => {
  assert.throws(() => tideStationsFromCatalogRows([]), CatalogUnavailableError);
});

test('catalog-shaped fixture rows rebuild the same tide station list', () => {
  const rebuilt = tideStationsFromCatalogRows(fileRows());
  assert.equal(rebuilt.length, 702);
  assert.deepEqual(
    rebuilt.map((row) => row.id).sort(),
    COOPS_NE_TIDE_CATALOG.map((row) => row.id).sort(),
  );
  for (const station of COOPS_NE_TIDE_CATALOG) {
    const row = rebuilt.find((item) => item.id === station.id);
    assert.ok(row, station.id);
    assert.equal(row?.name, station.name);
    assert.equal(row?.lat, station.lat);
    assert.equal(row?.lon, station.lon);
    assert.equal(row?.state, station.state);
    assert.equal(row?.waterTemp, station.waterTemp);
    assert.deepEqual(row?.live, station.live);
  }
  assert.deepEqual(tideStationRowsFrom(rebuilt), tideStationRows());
  assert.equal(stationFromParamIn(rebuilt, 'sandy-hook')?.officialName, 'Sandy Hook, Fort Hancock');
  assert.equal(stationFromParamIn(rebuilt, '8518750')?.officialName, 'NEW YORK (The Battery)');
  assert.equal(nearestTideWithinFrom(rebuilt, 40.5436508, -74.1261469)?.station, nearestTideWithin(40.5436508, -74.1261469)?.station);
});

test('flagship catalog labels restore the NOAA official names', () => {
  assert.equal(officialTideStationName('8518750', 'The Battery'), 'NEW YORK (The Battery)');
  assert.equal(officialTideStationName('8518995', 'Albany'), 'ALBANY');
  assert.equal(placeFromStation(COOPS_NE_TIDE_CATALOG.find((row) => row.id === '8410140')!).officialName, 'EASTPORT');
  assert.equal(stationFromParam('great-kills')?.id, '8519436');
});

test('catalog tide stations match the fixture list', async (t) => {
  if (!isDatabaseConfigured()) {
    t.skip('DATABASE_URL is required to compare catalog tide stations');
    return;
  }
  const catalog = await tideStationCatalog();
  assert.equal(catalog.length, 702);
  assert.deepEqual(
    catalog.map((row) => row.id).sort(),
    COOPS_NE_TIDE_CATALOG.map((row) => row.id).sort(),
  );
  for (const station of COOPS_NE_TIDE_CATALOG) {
    const row = catalog.find((item) => item.id === station.id);
    assert.ok(row, station.id);
    assert.equal(row?.name, station.name, station.id);
    assert.equal(row?.state, station.state, station.id);
    assert.equal(row?.waterTemp, station.waterTemp, station.id);
    assert.deepEqual(row?.live, [...station.live], station.id);
    assert.ok(Math.abs((row?.lat ?? 0) - station.lat) < 1e-6, station.id);
    assert.ok(Math.abs((row?.lon ?? 0) - station.lon) < 1e-6, station.id);
  }
  assert.equal(catalog.filter((row) => row.live.length > 0).length, 41);
  assert.deepEqual(tideStationRowsFrom(catalog), tideStationRows());
});
