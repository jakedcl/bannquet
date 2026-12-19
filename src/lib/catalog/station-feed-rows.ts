import type { StationEntry } from '@/lib/mountain-weather/station-directory';
import type { StationSource, StationTag } from '@/lib/mountain-weather/stations';

const FEED_CORE = ['id', 'source', 'name', 'tag', 'state', 'elevationFt'] as const;

export function stationEntryToFeedRow(entry: StationEntry, updatedAt = new Date()) {
  const extra: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(entry)) {
    if ((FEED_CORE as readonly string[]).includes(key)) continue;
    if (value !== undefined) extra[key] = value;
  }
  return {
    id: entry.id,
    source: entry.source,
    name: entry.name,
    tag: entry.tag,
    state: entry.state,
    elevationFt: entry.elevationFt,
    feedExtra: extra,
    updatedAt,
  };
}

export function stationFeedRowToEntry(row: {
  id: string;
  source: string;
  name: string;
  tag: string;
  state: string;
  elevationFt: number | null;
  feedExtra: Record<string, unknown>;
}): StationEntry {
  const extra = row.feedExtra ?? {};
  return {
    id: row.id,
    source: row.source as StationSource,
    name: row.name,
    tag: row.tag as StationTag,
    state: row.state,
    elevationFt: row.elevationFt,
    ...(extra as Omit<StationEntry, 'id' | 'source' | 'name' | 'tag' | 'state' | 'elevationFt'>),
  };
}