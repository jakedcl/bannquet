/**
 * Offline build: fetch official Northeast fishing GIS, tippecanoe → PMTiles, legend counts JSON.
 * Run: npm run tiles:fishing
 */
import { spawnSync } from 'node:child_process';
import { mkdirSync, writeFileSync, statSync, copyFileSync, rmSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { fetchFishingRegionForTiles } from '@/lib/fishing/fetch-fishing-region-for-tiles';
import {
  FISHING_GIS_FILL_KINDS,
  FISHING_GIS_LINE_KINDS,
  FISHING_GIS_POINT_KINDS,
} from '@/lib/maps/layers/fishing-meta';
import { loadFishingParkingForFishingTiles } from '@/lib/fishing/load-fishing-parking-for-fishing-tiles';
import { fishingLegendCountsFromGis } from '@/lib/maps/layers/fishing-legend-controls';
import {
  FISHING_STATIC_STATION_GIS_KINDS,
  fishingStaticWaterStationKindCounts,
  mergeFishingGisKindCounts,
} from '@/lib/maps/fishing-static-water-stations';
import { assertPointsLayer, readTileStats } from './verify-points-layer';
import { loadTileSourceCache, saveTileSourceCache } from '@/lib/tiles/tile-source-cache';
import type { FishingGisLoadResult } from '@/lib/fishing/fishing-gis-types';

const ROOT = path.resolve(fileURLToPath(new URL('.', import.meta.url)), '../..');
const OUT_DIR = path.join(ROOT, 'dist', 'fishing-tiles');
const SOURCE_CACHE_DIR = path.join(OUT_DIR, 'source-cache');
const PREVIEW_DIR = path.join(ROOT, 'public', 'fishing-tiles-preview');
const PREVIEW_MAX_BYTES = 4 * 1024 * 1024;
const MAX_ZOOM = 13;

const LINE_KINDS = new Set(FISHING_GIS_LINE_KINDS);
const FILL_KINDS = new Set(FISHING_GIS_FILL_KINDS);
const POINT_KINDS = new Set(FISHING_GIS_POINT_KINDS);
const STATIC_STATION_KINDS = new Set(FISHING_STATIC_STATION_GIS_KINDS);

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
      lakeClass: p.lakeClass,
    },
  };
}

function writeGeoJson(file: string, features: GeoJSON.Feature[]): void {
  writeFileSync(file, JSON.stringify({ type: 'FeatureCollection', features }));
}

function splitFeatures(features: GeoJSON.Feature[]): {
  points: GeoJSON.Feature[];
  lines: GeoJSON.Feature[];
  polygons: GeoJSON.Feature[];
} {
  const points: GeoJSON.Feature[] = [];
  const lines: GeoJSON.Feature[] = [];
  const polygons: GeoJSON.Feature[] = [];
  for (const feature of features) {
    const kind = feature.properties?.kind;
    if (kind && STATIC_STATION_KINDS.has(kind as (typeof FISHING_STATIC_STATION_GIS_KINDS)[number])) continue;
    const stripped = stripForTiles(feature);
    const geom = feature.geometry;
    if (!geom) continue;
    if (geom.type === 'Point' && kind === 'dec_parking') {
      points.push(stripped);
    } else if (geom.type === 'Point' && kind && POINT_KINDS.has(kind)) {
      points.push(stripped);
    } else if ((geom.type === 'LineString' || geom.type === 'MultiLineString') && kind && LINE_KINDS.has(kind)) {
      lines.push(stripped);
    } else if ((geom.type === 'Polygon' || geom.type === 'MultiPolygon') && kind && FILL_KINDS.has(kind)) {
      polygons.push(stripped);
    }
  }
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
    '-l', 'fgpoints',
    pointsPath,
  ]);
  run('tippecanoe', [
    ...common,
    '-o', shapesTiles,
    '-Z', '0',
    '-z', String(MAX_ZOOM),
    '-L', `fglines:${linesPath}`,
    '-L', `fgpoly:${polyPath}`,
  ]);
  run('tile-join', [...common, '-o', outPmtiles, pointsTiles, shapesTiles]);
  rmSync(pointsTiles, { force: true });
  rmSync(shapesTiles, { force: true });
}

async function main(): Promise<void> {
  const started = Date.now();
  mkdirSync(OUT_DIR, { recursive: true });

  const lastGood = loadTileSourceCache<FishingGisLoadResult>(SOURCE_CACHE_DIR);
  const { merged, featureCountByKind, skippedSources, sourcesForCache } = await fetchFishingRegionForTiles({
    gridStepDegrees: Number(process.env.FISHING_TILE_GRID_STEP ?? '1'),
    concurrency: Number(process.env.FISHING_TILE_FETCH_CONCURRENCY ?? '4'),
    lastGood,
  });
  saveTileSourceCache(SOURCE_CACHE_DIR, sourcesForCache);
  if (skippedSources.length > 0) {
    console.log(`  skipped upstream sources (kept last good where cached): ${skippedSources.join(', ')}`);
  }

  const parkingFeatures = await loadFishingParkingForFishingTiles({
    gridStepDegrees: Number(process.env.FISHING_TILE_GRID_STEP ?? '1'),
  });
  for (const feature of parkingFeatures) {
    merged.features.push(feature as (typeof merged.features)[number]);
    const kind = feature.properties?.kind;
    if (kind) featureCountByKind[kind] = (featureCountByKind[kind] ?? 0) + 1;
  }

  const staticCounts = fishingStaticWaterStationKindCounts();
  const mergedKindCounts = mergeFishingGisKindCounts(staticCounts, featureCountByKind);

  const legendCounts = fishingLegendCountsFromGis(mergedKindCounts, {
    river: 0,
    lake: 0,
    stocking: 0,
    parking: 0,
    putIns: 0,
  });
  writeFileSync(
    path.join(OUT_DIR, 'fishing-counts.json'),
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

  const { points, lines, polygons } = splitFeatures(merged.features);
  const pointsPath = path.join(OUT_DIR, 'points.geojson');
  const linesPath = path.join(OUT_DIR, 'lines.geojson');
  const polyPath = path.join(OUT_DIR, 'polygons.geojson');
  writeGeoJson(pointsPath, points);
  writeGeoJson(linesPath, lines);
  writeGeoJson(polyPath, polygons);

  const pmtilesPath = path.join(OUT_DIR, 'fishing.pmtiles');
  runTippecanoe(pointsPath, linesPath, polyPath, pmtilesPath);

  const pointsByZoom = assertPointsLayer(readTileStats(pmtilesPath), points.length, 'fgpoints');
  const bytes = statSync(pmtilesPath).size;
  const elapsed = ((Date.now() - started) / 1000).toFixed(1);

  console.log('Fishing PMTiles build complete');
  console.log(`  time: ${elapsed}s`);
  console.log(`  pmtiles: ${pmtilesPath} (${bytes} bytes)`);
  console.log(`  points: ${points.length}, lines: ${lines.length}, polygons: ${polygons.length}`);
  console.log(`  points layer verified: ${points.length} at zoom 0, ${pointsByZoom.get(MAX_ZOOM) ?? 0} at zoom ${MAX_ZOOM}`);
  console.log('  legendCounts:', JSON.stringify(legendCounts));

  if (bytes <= PREVIEW_MAX_BYTES && process.env.FISHING_TILE_PREVIEW_COPY === '1') {
    mkdirSync(PREVIEW_DIR, { recursive: true });
    for (const name of ['fishing.pmtiles', 'fishing-counts.json']) {
      copyFileSync(path.join(OUT_DIR, name), path.join(PREVIEW_DIR, name));
    }
    console.log(`  preview copies: ${PREVIEW_DIR}`);
  }

  if (process.env.R2_ACCOUNT_ID && process.env.R2_BUCKET && process.env.AWS_ACCESS_KEY_ID) {
    const key = process.env.R2_FISHING_PREFIX ?? 'fishing/v1/';
    const endpoint = `https://${process.env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`;
    for (const file of ['fishing.pmtiles', 'fishing-counts.json']) {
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