/**
 * Guards the backcountry PMTiles build: every official point must be present in the `bcpoints` layer
 * at every zoom (tippecanoe can silently drop or skip a layer, which once left the file with no pins).
 */
import { spawnSync } from 'node:child_process';

export const POINTS_LAYER = 'bcpoints';

export type TileStat = {
  zoom: number;
  layers: Record<string, { points: number; lines: number; polygons: number }>;
};

/** Sums `bcpoints` features per zoom from `tippecanoe-decode --stats` output. */
export function pointsPerZoom(stats: TileStat[], layerName = POINTS_LAYER): Map<number, number> {
  const byZoom = new Map<number, number>();
  for (const tile of stats) {
    const layer = tile.layers[layerName];
    byZoom.set(tile.zoom, (byZoom.get(tile.zoom) ?? 0) + (layer?.points ?? 0));
  }
  return byZoom;
}

/**
 * Throws unless the points layer exists with at least `expected` features at every zoom the file covers.
 * Tiles can repeat a point near their edge (buffer), so counts may exceed `expected`, never fall below it.
 * At zoom 0 the world is one tile, so that count must match exactly.
 */
export function assertPointsLayer(stats: TileStat[], expected: number, layerName = POINTS_LAYER): Map<number, number> {
  if (expected <= 0) throw new Error('No points were fetched; refusing to publish tiles without pins.');
  const byZoom = pointsPerZoom(stats, layerName);
  if (byZoom.size === 0) throw new Error('PMTiles output has no tiles.');
  const problems: string[] = [];
  for (const [zoom, count] of [...byZoom].sort((a, b) => a[0] - b[0])) {
    if (count < expected) problems.push(`zoom ${zoom}: ${count} of ${expected} points`);
  }
  const z0 = byZoom.get(0) ?? 0;
  if (z0 !== expected) problems.push(`zoom 0 has ${z0} points, expected exactly ${expected}`);
  if (problems.length) throw new Error(`PMTiles ${layerName} layer is incomplete: ${problems.join('; ')}`);
  return byZoom;
}

export function readTileStats(pmtilesPath: string): TileStat[] {
  const out = spawnSync('tippecanoe-decode', ['--stats', pmtilesPath], {
    encoding: 'utf8',
    maxBuffer: 1024 * 1024 * 1024,
  });
  if (out.status !== 0) throw new Error(`tippecanoe-decode failed: ${out.stderr || out.error?.message}`);
  return JSON.parse(out.stdout) as TileStat[];
}
