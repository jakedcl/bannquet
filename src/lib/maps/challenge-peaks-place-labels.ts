import { buildMountainsFromFiles } from '@/lib/catalog/import/mountains-from-files';

const CHALLENGE_SHORTS_BY_PLACE_ID = new Map(
  buildMountainsFromFiles()
    .filter((mountain) => mountain.peaks.length > 0)
    .map((mountain) => [mountain.id, [...new Set(mountain.peaks.map((peak) => peak.listShort).filter(Boolean))]]),
);

/** Challenge list shorts (ADK 46, NH 48, …) tied to a mountain place through list-pairs.json. */
export function challengeListShortsForPlaceId(placeId: string): string[] {
  return CHALLENGE_SHORTS_BY_PLACE_ID.get(placeId) ?? [];
}