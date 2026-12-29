/**
 * Offline build: fetch official Northeast backcountry GeoJSON, tippecanoe → PMTiles, legend counts JSON.
 * Run: npm run tiles:backcountry
 * Needs network, tippecanoe on PATH (apt install tippecanoe).
 */
import { spawnSync } from 'node:child_process';
import { mkdirSync, writeFileSync, statSync, copyFileSync, rmSync } from 'node:fs';
import path from 'node:path';
import { backcountryLegendCountsFromLoad } from '@/lib/maps/layers/backcountry-legend-controls';
import { fetchBackcountryRegionForTiles } from '@/lib/backcountry/fetch-backcountry-region';
import { loadFishingParkingForBackcountryTiles } from '@/lib/backcountry/merge-fishing-parking-tiles';
import type { SplitBackcountryCollections } from '@/lib/backcountry/backcountry-merge';
import { BACKCOUNTRY_POINT_KINDS } from '@/lib/maps/layers/backcountry-meta';
import { assertPointsLayer, readTileStats } from './verify-points-layer';
import { loadTileSourceCache, saveTileSourceCache } from '@/lib/tiles/tile-source-cache';
import type { BackcountryLoadResult } from '@/lib/backcountry/load-result';

import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('.', import.meta.url)), '../..');
const OUT_DIR = path.join(ROOT, 'dist', 'backcountry-tiles');
const SOURCE_CACHE_DIR = path.join(OUT_DIR, 'source-cache');
const PREVIEW_DIR = path.join(ROOT, 'public', 'backcountry-tiles-preview');
const PREVIEW_MAX_BYTES = 4 * 1024 * 1024;
/** Highest zoom tiled, for every layer (a fixed value keeps the points and shapes files aligned). */
const MAX_ZOOM = 13;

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

function run(cmd: string, args: string[]): void {
  const res = spawnSync(cmd, args, { encoding: 'utf8', stdio: 'pipe', maxBuffer: 256 * 1024 * 1024 });
  if (res.status !== 0) {
    const hint = res.error?.message?.includes('ENOENT')
      ? `Install ${cmd} (e.g. apt install tippecanoe on Linux).`
      : '';
    throw new Error(`${cmd} failed: ${res.stderr || res.error?.message}\n${hint}`);
  }
}

/**
 * Points are tiled on their own with `-r1` (never drop a point), because tippecanoe's `-r` is a global
 * flag: it cannot be attached to one layer through `-L name:file` (that reads the suffix as part of the
 * file name and silently skips the layer). Lines and polygons may simplify. `tile-join` merges both.
 */
function runTippecanoe(pointsPath: string, linesPath: string, polyPath: string, outPmtiles: string): void {
  const pointsTiles = path.join(OUT_DIR, 'points.pmtiles');
  const shapesTiles = path.join(OUT_DIR, 'lines-polygons.pmtiles');
  const common = ['-q', '--force', '--no-tile-size-limit'];

  run('tippecanoe', [
    ...common,
    '-o', pointsTiles,
    '-Z', '0',
    '-z', String(MAX_ZOOM),
    '-r1',
    '-l', 'bcpoints',
    pointsPath,
  ]);
  run('tippecanoe', [
    ...common,
    '-o', shapesTiles,
    '-Z', '0',
    '-z', String(MAX_ZOOM),
    '-L', `bclines:${linesPath}`,
    '-L', `bcpoly:${polyPath}`,
  ]);
  run('tile-join', [...common, '-o', outPmtiles, pointsTiles, shapesTiles]);
  rmSync(pointsTiles, { force: true });
  rmSync(shapesTiles, { force: true });
}

async function main(): Promise<void> {
  const started = Date.now();
  mkdirSync(OUT_DIR, { recursive: true });

  const lastGood = loadTileSourceCache<BackcountryLoadResult>(SOURCE_CACHE_DIR);
  const { split, featureCountByKind, skippedSources, sourcesForCache } = await fetchBackcountryRegionForTiles({
    gridStepDegrees: Number(process.env.BACKCOUNTRY_TILE_GRID_STEP ?? '1'),
    concurrency: Number(process.env.BACKCOUNTRY_TILE_FETCH_CONCURRENCY ?? '4'),
    lastGood,
  });
  saveTileSourceCache(SOURCE_CACHE_DIR, sourcesForCache);
  if (skippedSources.length > 0) {
    console.log(`  skipped upstream sources (kept last good where cached): ${skippedSources.join(', ')}`);
  }

  const splitGeo = splitCollections(split);
  const points = [...splitGeo.points];
  const lines = splitGeo.lines;
  const polygons = splitGeo.polygons;
  const fishingParking = await loadFishingParkingForBackcountryTiles({
    gridStepDegrees: Number(process.env.BACKCOUNTRY_TILE_GRID_STEP ?? '1'),
  });
  const parkingIds = new Set(
    points.filter((f) => f.properties?.kind === 'parking').map((f) => String(f.properties?.objectId ?? f.id)),
  );
  for (const feature of fishingParking.map(stripForTiles)) {
    const id = String(feature.properties?.objectId ?? '');
    if (id && parkingIds.has(id)) continue;
    if (id) parkingIds.add(id);
    points.push(feature);
    featureCountByKind.parking = (featureCountByKind.parking ?? 0) + 1;
  }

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

  const pointsPath = path.join(OUT_DIR, 'points.geojson');
  const linesPath = path.join(OUT_DIR, 'lines.geojson');
  const polyPath = path.join(OUT_DIR, 'polygons.geojson');
  writeGeoJson(pointsPath, points);
  writeGeoJson(linesPath, lines);
  writeGeoJson(polyPath, polygons);

  const pmtilesPath = path.join(OUT_DIR, 'backcountry.pmtiles');
  runTippecanoe(pointsPath, linesPath, polyPath, pmtilesPath);

  const pointsByZoom = assertPointsLayer(readTileStats(pmtilesPath), points.length);
  const bytes = statSync(pmtilesPath).size;
  const elapsed = ((Date.now() - started) / 1000).toFixed(1);

  console.log('Backcountry PMTiles build complete');
  console.log(`  time: ${elapsed}s`);
  console.log(`  pmtiles: ${pmtilesPath} (${bytes} bytes)`);
  console.log(`  points: ${points.length}, lines: ${lines.length}, polygons: ${polygons.length}`);
  console.log(`  points layer verified: ${points.length} at zoom 0, ${pointsByZoom.get(MAX_ZOOM) ?? 0} tile features at zoom ${MAX_ZOOM}`);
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