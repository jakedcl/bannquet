import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { MAX_DISTANCE_M } from './constants';
import { distanceM } from './geo';
import { sampleHeight, tileBounds, tilesCoveringCircle, type TileId } from './tiles';

type BumpPeak = { lat: number; lng: number; elevationM: number };

const VALLEY_FLOOR_M = 250;
/** Wide enough that summit samples near listed peaks read near catalog elevation. */
const BUMP_SIGMA_M = 1_800;

let bumpPeaks: BumpPeak[] | null = null;

function loadBumpPeaks(): BumpPeak[] {
  if (bumpPeaks) return bumpPeaks;
  const root = path.join(fileURLToPath(new URL('.', import.meta.url)), '../../..');
  const files = ['config/challenges/adk46.json', 'config/challenges/nh48.json'];
  const all: BumpPeak[] = [];
  for (const rel of files) {
    const data = JSON.parse(readFileSync(path.join(root, rel), 'utf8')) as {
      peaks: { lat: number; lng: number; elevationFt: number }[];
    };
    for (const peak of data.peaks) {
      all.push({
        lat: peak.lat,
        lng: peak.lng,
        elevationM: peak.elevationFt / 3.280839895,
      });
    }
  }
  bumpPeaks = all;
  return all;
}

function syntheticElevation(lat: number, lng: number, peaks: BumpPeak[]): number {
  let h = VALLEY_FLOOR_M;
  for (const peak of peaks) {
    const d = distanceM(lat, lng, peak.lat, peak.lng);
    const bump = peak.elevationM * Math.exp(-(d * d) / (2 * BUMP_SIGMA_M * BUMP_SIGMA_M));
    if (bump > h) h = bump;
  }
  return h;
}

const gridCache = new Map<string, Float32Array>();

function syntheticTerrariumGrid(tile: TileId, peaks: BumpPeak[]): Float32Array {
  const key = `${tile.z}/${tile.x}/${tile.y}`;
  const cached = gridCache.get(key);
  if (cached) return cached;
  const heights = new Float32Array(256 * 256);
  const box = tileBounds(tile);
  for (let py = 0; py < 256; py += 1) {
    const lat = box.north - ((py + 0.5) / 256) * (box.north - box.south);
    for (let px = 0; px < 256; px += 1) {
      const lng = box.west + ((px + 0.5) / 256) * (box.east - box.west);
      heights[py * 256 + px] = syntheticElevation(lat, lng, peaks);
    }
  }
  gridCache.set(key, heights);
  return heights;
}

const SUMMIT_VIEW_CLOSE_RADIUS_M = 8_000;
const SUMMIT_VIEW_CLOSE_ZOOM = 12;

/** In-memory Terrarium-style height grids for summit-view integration tests (no binary fixtures). */
export function loadSummitViewGrids(lat: number, lng: number): Map<string, Float32Array> {
  const peaks = loadBumpPeaks();
  const grids = new Map<string, Float32Array>();
  const add = (tile: TileId) => {
    const mapKey = `${tile.z}/${tile.x}/${tile.y}`;
    if (grids.has(mapKey)) return;
    grids.set(mapKey, syntheticTerrariumGrid(tile, peaks));
  };
  for (const tile of tilesCoveringCircle(lat, lng, SUMMIT_VIEW_CLOSE_RADIUS_M, SUMMIT_VIEW_CLOSE_ZOOM)) add(tile);
  for (const tile of tilesCoveringCircle(lat, lng, MAX_DISTANCE_M, 8)) add(tile);
  return grids;
}

export { sampleHeight };