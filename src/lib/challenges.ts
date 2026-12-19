import type { TrackPoint } from '@/lib/gpx';
import { getCatalogBlob } from '@/lib/catalog/blobs';
import { CATALOG_BLOB_KEYS } from '@/lib/catalog/blob-keys';
import {
  asChallenge,
  asChallengeGroups,
  type Challenge,
  type ChallengeFile,
  type ChallengeGroup,
  type ChallengePeak,
} from '@/lib/challenges/validate';

export type { Challenge, ChallengeGroup, ChallengePeak };

/** About 500 feet. Enough for tree cover and a drifted GPS, not the next peak. */
export const SUMMIT_MATCH_METERS = 152;

/** A route upload only suggests a summit the line actually passes. */
export const SUMMIT_SUGGEST_METERS = 50;

const METERS_PER_DEGREE_LAT = 111_320;

export async function loadChallenges(): Promise<Challenge[]> {
  const files = await getCatalogBlob<ChallengeFile[]>(CATALOG_BLOB_KEYS.challengeLists);
  return files.map((file) => asChallenge(file));
}

export async function loadGroups(): Promise<ChallengeGroup[]> {
  const [files, groupsJson] = await Promise.all([
    getCatalogBlob<ChallengeFile[]>(CATALOG_BLOB_KEYS.challengeLists),
    getCatalogBlob<Array<{ id: string; name: string; short: string; lists: string[] }>>(CATALOG_BLOB_KEYS.challengeGroups),
  ]);
  return asChallengeGroups(files, groupsJson);
}

export async function groupPeaks(group: ChallengeGroup): Promise<Array<ChallengePeak & { listId: string }>> {
  const wanted = new Set(group.listIds);
  const peaks = await allPeaks();
  return peaks.filter((peak) => wanted.has(peak.listId));
}

export async function allPeaks(): Promise<Array<ChallengePeak & { listId: string }>> {
  const challenges = await loadChallenges();
  return challenges.flatMap((challenge) => challenge.peaks.map((peak) => ({ ...peak, listId: challenge.id })));
}

export function challengeProgress(total: number, climbed: number): { total: number; climbed: number; complete: boolean } {
  const safeTotal = Math.max(0, total);
  const safeClimbed = Math.max(0, Math.min(safeTotal, climbed));
  return { total: safeTotal, climbed: safeClimbed, complete: safeTotal > 0 && safeClimbed >= safeTotal };
}

function distanceToSegmentMeters(
  point: { lat: number; lng: number },
  start: { lat: number; lng: number },
  end: { lat: number; lng: number },
): number {
  const lat0 = (((start.lat + end.lat) / 2) * Math.PI) / 180;
  const kx = METERS_PER_DEGREE_LAT * Math.cos(lat0);
  const ky = METERS_PER_DEGREE_LAT;
  const bx = (end.lng - start.lng) * kx;
  const by = (end.lat - start.lat) * ky;
  const px = (point.lng - start.lng) * kx;
  const py = (point.lat - start.lat) * ky;
  const len2 = bx * bx + by * by;
  const t = len2 === 0 ? 0 : Math.max(0, Math.min(1, (px * bx + py * by) / len2));
  return Math.hypot(px - bx * t, py - by * t);
}

export function peaksNearTrack(
  points: TrackPoint[],
  peaks: ChallengePeak[],
  radiusM = SUMMIT_MATCH_METERS,
): string[] {
  if (points.length === 0 || peaks.length === 0) return [];
  const matched: string[] = [];
  for (const peak of peaks) {
    let nearest = Number.POSITIVE_INFINITY;
    if (points.length === 1) {
      const only = points[0];
      if (only) nearest = distanceToSegmentMeters(peak, only, only);
    } else {
      for (let index = 1; index < points.length; index += 1) {
        const start = points[index - 1];
        const end = points[index];
        if (!start || !end) continue;
        nearest = Math.min(nearest, distanceToSegmentMeters(peak, start, end));
        if (nearest <= radiusM) break;
      }
    }
    if (nearest <= radiusM) matched.push(peak.slug);
  }
  return matched;
}

export function suggestSummits(
  points: TrackPoint[],
  climbed: ReadonlySet<string>,
  peaks: ChallengePeak[],
): Array<{ slug: string; name: string }> {
  const open = peaks.filter((peak) => !climbed.has(peak.slug));
  const near = new Set(peaksNearTrack(points, open, SUMMIT_SUGGEST_METERS));
  return open.filter((peak) => near.has(peak.slug)).map((peak) => ({ slug: peak.slug, name: peak.name }));
}