export type ChallengePeak = {
  slug: string;
  name: string;
  elevationFt: number;
  lat: number;
  lng: number;
  winter?: boolean;
  note?: string;
};

export type Challenge = {
  id: string;
  name: string;
  short: string;
  peaks: ChallengePeak[];
};

export type ChallengeGroup = {
  id: string;
  name: string;
  short: string;
  listIds: string[];
};

export type ChallengeFile = {
  id: string;
  name: string;
  short: string;
  peaks: Array<ChallengePeak & { winter?: boolean; note?: string }>;
};

type GroupFile = {
  id: string;
  name: string;
  short: string;
  lists: string[];
};

export function asChallenge(file: ChallengeFile): Challenge {
  if (!/^[a-z0-9]+$/.test(file.id)) throw new Error(`Challenge id ${file.id} should be simple letters and numbers.`);
  if (!file.name || !file.short) throw new Error(`Challenge ${file.id} needs a name.`);
  if (file.peaks.length === 0) throw new Error(`Challenge ${file.id} has no peaks.`);
  const slugs = new Set<string>();
  for (const peak of file.peaks) {
    if (!peak.slug.startsWith(`${file.id}_`)) throw new Error(`${peak.slug} should start with ${file.id}_`);
    if (slugs.has(peak.slug)) throw new Error(`Duplicate peak ${peak.slug}`);
    slugs.add(peak.slug);
    if (peak.lat < -90 || peak.lat > 90 || peak.lng < -180 || peak.lng > 180) {
      throw new Error(`${peak.slug} is not a real coordinate.`);
    }
    if (!Number.isFinite(peak.elevationFt) || peak.elevationFt < 1000) {
      throw new Error(`${peak.slug} is missing an elevation.`);
    }
    if (peak.winter != null && typeof peak.winter !== 'boolean') {
      throw new Error(`${peak.slug} has a bad winter flag.`);
    }
    if (peak.note != null && typeof peak.note !== 'string') {
      throw new Error(`${peak.slug} has a bad note.`);
    }
  }
  return {
    id: file.id,
    name: file.name,
    short: file.short,
    peaks: [...file.peaks]
      .map((peak) => ({
        slug: peak.slug,
        name: peak.name,
        elevationFt: peak.elevationFt,
        lat: peak.lat,
        lng: peak.lng,
        ...(peak.winter ? { winter: true } : {}),
        ...(peak.note ? { note: peak.note } : {}),
      }))
      .sort((a, b) => a.name.localeCompare(b.name)),
  };
}

export function asChallengeGroups(files: ChallengeFile[], groupsJson: GroupFile[]): ChallengeGroup[] {
  const known = new Set(files.map((file) => file.id));
  return groupsJson.map((group) => {
    if (!/^[a-z0-9]+$/.test(group.id)) throw new Error(`Group id ${group.id} should be simple letters and numbers.`);
    if (!group.name || !group.short) throw new Error(`Group ${group.id} needs a name.`);
    if (!Array.isArray(group.lists) || group.lists.length === 0) throw new Error(`Group ${group.id} needs lists.`);
    for (const listId of group.lists) {
      if (!known.has(listId)) throw new Error(`Group ${group.id} points at a missing list ${listId}.`);
    }
    return { id: group.id, name: group.name, short: group.short, listIds: [...group.lists] };
  });
}