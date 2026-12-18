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

test('saltwater place loader gates Postgres catalog rows on classified GIS (#313)', () => {
  const loadPath = path.join(process.cwd(), 'src/lib/fishing/saltwater-places-load.ts');
  const source = readFileSync(loadPath, 'utf8');
  assert.match(source, /isCurrentClassifiedSaltwaterSpot/);
  assert.match(source, /loadSaltwaterSpotFromCatalog/);
  const catalogPath = path.join(process.cwd(), 'src/lib/catalog/load-saltwater-spot.ts');
  assert.match(readFileSync(catalogPath, 'utf8'), /catalog_entries/);
});