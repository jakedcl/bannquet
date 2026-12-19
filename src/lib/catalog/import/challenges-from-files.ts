import adk46 from '../../../../config/challenges/adk46.json';
import cat3500 from '../../../../config/challenges/cat3500.json';
import me4000 from '../../../../config/challenges/me4000.json';
import nh48 from '../../../../config/challenges/nh48.json';
import vt4000 from '../../../../config/challenges/vt4000.json';
import groupsJson from '../../../../config/challenges/groups.json';
import { asChallenge, asChallengeGroups, type Challenge, type ChallengeGroup, type ChallengePeak } from '@/lib/challenges/validate';

const CHALLENGE_FILES = [cat3500, adk46, nh48, vt4000, me4000];

/** Import script and `buildCatalogSeed` only — not for runtime pages. */
export function loadChallengesFromFiles(): Challenge[] {
  return CHALLENGE_FILES.map((file) => asChallenge(file));
}

export function allPeaksFromFiles(): Array<ChallengePeak & { listId: string }> {
  return loadChallengesFromFiles().flatMap((challenge) =>
    challenge.peaks.map((peak) => ({ ...peak, listId: challenge.id })),
  );
}

export function loadGroupsFromFiles(): ChallengeGroup[] {
  return asChallengeGroups(CHALLENGE_FILES, groupsJson);
}

export function groupPeaksFromFiles(group: ChallengeGroup): Array<ChallengePeak & { listId: string }> {
  const wanted = new Set(group.listIds);
  return allPeaksFromFiles().filter((peak) => wanted.has(peak.listId));
}