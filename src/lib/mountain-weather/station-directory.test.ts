import assert from 'node:assert/strict';
import test from 'node:test';
import { buildStationDirectoryFromConfigs } from './station-directory-build';
import { stationPagePath } from './station-links';

function findInDirectory(id: string) {
  const wanted = id.toUpperCase();
  return buildStationDirectoryFromConfigs().find((entry) => entry.id.toUpperCase() === wanted) ?? null;
}

test('every station has a unique id, so every station gets exactly one page', () => {
  const ids = buildStationDirectoryFromConfigs().map((entry) => entry.id.toUpperCase());
  const duplicates = ids.filter((id, i) => ids.indexOf(id) !== i);
  assert.deepEqual(duplicates, []);
});

test('ids work in a web address, and a station can be found by id in any letter case', () => {
  for (const entry of buildStationDirectoryFromConfigs()) {
    assert.match(entry.id, /^[A-Za-z0-9-]+$/, entry.id);
    assert.equal(findInDirectory(entry.id.toLowerCase())?.id, entry.id);
  }
  assert.equal(stationPagePath('SUMT'), '/weather/stations/SUMT');
  assert.equal(findInDirectory('NOPE'), null);
});

test('every source in use has stations in the directory', () => {
  const sources = new Set(buildStationDirectoryFromConfigs().map((entry) => entry.source));
  for (const source of ['NWS', 'MWO', 'NYSM', 'ASRC', 'WEATHERLINK', 'AMBIENT', 'RESORT', 'NOHRSC', 'COCORAHS', 'NRCS', 'NWS_HYD'])
    assert.ok(sources.has(source as never), source);
});

test('station names are unique, so a name in a list can link to its page', () => {
  const directory = buildStationDirectoryFromConfigs();
  const names = directory.map((entry) => entry.name);
  assert.deepEqual(names.filter((n, i) => names.indexOf(n) !== i), []);
  assert.equal(directory.find((entry) => entry.name === 'Whiteface Mountain')?.id, 'WFMS');
  assert.equal(directory.find((entry) => entry.name === 'No such place')?.id ?? null, null);
});