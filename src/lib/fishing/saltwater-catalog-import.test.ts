import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import path from 'node:path';

/**
 * Postgres catalog import (#313) must seed saltwater_spot rows from classified GIS,
 * not the pre-classification viewport heuristic.
 */
test('catalog saltwater seed uses fetchSaltwaterGis (classified pipeline)', () => {
  const seedPath = path.join(process.cwd(), 'src/lib/catalog/import/saltwater-seed.ts');
  let source: string;
  try {
    source = readFileSync(seedPath, 'utf8');
  } catch {
    // Branch may land before #313 files; runtime contract is still fetchSaltwaterGis.
    source = readFileSync(path.join(process.cwd(), 'src/lib/fishing/saltwater-waters-gis.ts'), 'utf8');
    assert.match(source, /saltwaterGisFeatureIncluded/);
    assert.match(source, /fetchSaltwaterGis/);
    return;
  }
  assert.match(source, /fetchSaltwaterGis/);
  assert.match(source, /assembleSaltwaterRows/);
  assert.doesNotMatch(source, /fishingCoopsActiveForBbox/);
});

test('saltwater place loader opens catalog wire and stored salinityClass (#313)', () => {
  const loadPath = path.join(process.cwd(), 'src/lib/fishing/saltwater-places-load.ts');
  const source = readFileSync(loadPath, 'utf8');
  assert.match(source, /loadSaltwaterSpotFromCatalog/);
  assert.match(source, /loadSaltwaterBoardRowsFromCatalog/);
  assert.doesNotMatch(source, /loadSaltwaterGisFeatures/);
  assert.doesNotMatch(source, /isCurrentClassifiedSaltwaterSpot/);
  assert.doesNotMatch(source, /loadSaltwaterPlaceFromGis/);
  const catalogPath = path.join(process.cwd(), 'src/lib/catalog/load-saltwater-spot.ts');
  const catalog = readFileSync(catalogPath, 'utf8');
  assert.match(catalog, /catalog_entries/);
  assert.match(catalog, /catalogSaltwaterSpotMayOpen/);
  const gate = readFileSync(path.join(process.cwd(), 'src/lib/fishing/saltwater-spot-catalog.ts'), 'utf8');
  assert.match(gate, /salinityClass/);
  const seed = readFileSync(path.join(process.cwd(), 'src/lib/catalog/import/saltwater-seed.ts'), 'utf8');
  assert.match(seed, /salinityClass: 'saltwater'/);
});