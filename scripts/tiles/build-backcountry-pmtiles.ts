/**
 * Offline build: fetch official Northeast backcountry GeoJSON, tippecanoe → PMTiles, legend counts JSON.
 * Run: npm run tiles:backcountry
 * Needs network, tippecanoe on PATH (apt install tippecanoe).
 */
import { spawnSync } from 'node:child_process';
import { mkdirSync, writeFileSync, statSync, copyFileSync } from 'node:fs';
import path from 'node:path';
import { backcountryLegendCountsFromLoad } from '@/lib/maps/layers/backcountry-legend-controls';
import { fetchBackcountryRegionForTiles } from '@/lib/backcountry/fetch-backcountry-region';
import type { SplitBackcountryCollections } from '@/lib/backcountry/backcountry-merge';
import { BACKCOUNTRY_POINT_KINDS } from '@/lib/maps/layers/backcountry-meta';

import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('.', import.meta.url)), '../..');
const OUT_DIR = path.join(ROOT, 'dist', 'backcountry-tiles');
const PREVIEW_DIR = path.join(ROOT, 'public', 'backcountry-tiles-preview');
const PREVIEW_MAX_BYTES = 4 * 1024 * 1024;

function stripForTiles(feature: GeoJSON.Feature): GeoJSON.Feature {
  const p = feature.properties ?? {};
  return {
    type: 'Feature',
    geometry: feature.geometry,
    properties: {
      kind: p.kind,
      name: p.name,
      source: p.source,
      state: p.state,
      href: p.href,
      objectId: p.objectId,
    },
  };
}

function writeGeoJson(file: string, features: GeoJSON.Feature[]): void {
  writeFileSync(file, JSON.stringify({ type: 'FeatureCollection', features }));
}

function splitCollections(split: SplitBackcountryCollections): {
  points: GeoJSON.Feature[];
  lines: GeoJSON.Feature[];
  polygons: GeoJSON.Feature[];
} {
  const points = BACKCOUNTRY_POINT_KINDS.flatMap((kind) => split.points[kind]).map(stripForTiles);
  const lines = [...split.trails, ...split.atTrails, ...split.boundaries].map(stripForTiles);
  const polygons = split.publicLand.map(stripForTiles);
  return { points, lines, polygons };
}

function runTippecanoe(pointsPath: string, linesPath: string, polyPath: string, outPmtiles: string): void {
  const args = [
    '-o',
    outPmtiles,
    '-zg',
    '--force',
    '--no-tile-size-limit',
    '--extend-zooms-if-still-dropping',
    '-L',
    `bcpoints:${pointsPath}:r1`,
    '-L',
    `bclines:${linesPath}`,
    '-L',
    `bcpoly:${polyPath}`,
  ];
  const tip = spawnSync('tippecanoe', args, { encoding: 'utf8', stdio: 'pipe' });
  if (tip.status !== 0) {
    const hint =
      tip.error?.message?.includes('ENOENT')
        ? 'Install tippecanoe (e.g. apt install tippecanoe on Linux).'
        : '';
    throw new Error(`tippecanoe failed: ${tip.stderr || tip.error?.message}\n${hint}`);
  }
}

async function main(): Promise<void> {
  const started = Date.now();
  mkdirSync(OUT_DIR, { recursive: true });

  const { split, featureCountByKind } = await fetchBackcountryRegionForTiles({
    gridStepDegrees: Number(process.env.BACKCOUNTRY_TILE_GRID_STEP ?? '1'),
    concurrency: Number(process.env.BACKCOUNTRY_TILE_FETCH_CONCURRENCY ?? '4'),
  });

  const legendCounts = backcountryLegendCountsFromLoad(featureCountByKind);
  const countsPath = path.join(OUT_DIR, 'backcountry-counts.json');
  writeFileSync(
    countsPath,
    JSON.stringify(
      {
        builtAt: new Date().toISOString(),
        featureCountByKind,
        legendCounts,
      },
      null,
      2,
    ),
  );

  const { points, lines, polygons } = splitCollections(split);
  const pointsPath = path.join(OUT_DIR, 'points.geojson');
  const linesPath = path.join(OUT_DIR, 'lines.geojson');
  const polyPath = path.join(OUT_DIR, 'polygons.geojson');
  writeGeoJson(pointsPath, points);
  writeGeoJson(linesPath, lines);
  writeGeoJson(polyPath, polygons);

  const pmtilesPath = path.join(OUT_DIR, 'backcountry.pmtiles');
  runTippecanoe(pointsPath, linesPath, polyPath, pmtilesPath);

  const bytes = statSync(pmtilesPath).size;
  const elapsed = ((Date.now() - started) / 1000).toFixed(1);

  console.log('Backcountry PMTiles build complete');
  console.log(`  time: ${elapsed}s`);
  console.log(`  pmtiles: ${pmtilesPath} (${bytes} bytes)`);
  console.log(`  points: ${points.length}, lines: ${lines.length}, polygons: ${polygons.length}`);
  console.log('  legendCounts:', JSON.stringify(legendCounts));

  if (bytes <= PREVIEW_MAX_BYTES && process.env.BACKCOUNTRY_TILE_PREVIEW_COPY === '1') {
    mkdirSync(PREVIEW_DIR, { recursive: true });
    for (const name of ['backcountry.pmtiles', 'backcountry-counts.json']) {
      copyFileSync(path.join(OUT_DIR, name), path.join(PREVIEW_DIR, name));
    }
    console.log(`  preview copies: ${PREVIEW_DIR}`);
  }

  if (process.env.R2_ACCOUNT_ID && process.env.R2_BUCKET && process.env.AWS_ACCESS_KEY_ID) {
    const key = process.env.R2_BACKCOUNTRY_PREFIX ?? 'backcountry/v1/';
    const endpoint = `https://${process.env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`;
    for (const file of ['backcountry.pmtiles', 'backcountry-counts.json']) {
      const dest = `s3://${process.env.R2_BUCKET}/${key}${file}`;
      const sync = spawnSync(
        'aws',
        ['s3', 'cp', path.join(OUT_DIR, file), dest, '--endpoint-url', endpoint],
        { encoding: 'utf8', stdio: 'inherit' },
      );
      if (sync.status !== 0) throw new Error(`R2 upload failed for ${file}`);
    }
    console.log(`  uploaded to R2 prefix ${key}`);
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});